import { Router, Response } from 'express';
import { SwapRequest, SWAP_STATUSES } from '../models/SwapRequest';
import { Product } from '../models/Product';
import { PickupLocation } from '../models/PickupLocation';
import { requireAuth, AuthenticatedRequest } from '../middleware/auth';
import { asCleanNumber, asCleanString, isValidObjectId } from '../utils/security';

const router = Router();

// GET /api/swaps
router.get('/', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const [incoming, outgoing] = await Promise.all([
      SwapRequest.find({ receiver: req.userId })
        .populate('proposer', 'name department year hostelOrBlock ratingAverage ratingCount')
        .populate('requestedProduct', 'title price imageUrl category condition status')
        .populate('offeredProduct', 'title price imageUrl category condition status')
        .populate('pickupLocation', 'name zone timings')
        .sort({ createdAt: -1 }),
      SwapRequest.find({ proposer: req.userId })
        .populate('receiver', 'name department year hostelOrBlock ratingAverage ratingCount')
        .populate('requestedProduct', 'title price imageUrl category condition status')
        .populate('offeredProduct', 'title price imageUrl category condition status')
        .populate('pickupLocation', 'name zone timings')
        .sort({ createdAt: -1 }),
    ]);

    res.json({ incoming, outgoing });
  } catch {
    res.status(500).json({ error: 'Failed to load swap requests.' });
  }
});

// POST /api/swaps
router.post('/', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const requestedProductId = asCleanString(req.body?.requestedProductId, 40);
    const offeredProductId = asCleanString(req.body?.offeredProductId, 40);
    const pickupLocationId = asCleanString(req.body?.pickupLocationId, 40);
    const cashAdjustment =
      req.body?.cashAdjustment !== undefined
        ? asCleanNumber(req.body.cashAdjustment, -100000, 100000) ?? 0
        : 0;
    const message = asCleanString(req.body?.message, 500) || '';

    if (!requestedProductId || !isValidObjectId(requestedProductId)) {
      res.status(400).json({ error: 'Invalid target product selected.' });
      return;
    }
    if (!offeredProductId || !isValidObjectId(offeredProductId)) {
      res.status(400).json({ error: 'Please select one of your active listings to offer in trade.' });
      return;
    }
    if (requestedProductId === offeredProductId) {
      res.status(400).json({ error: 'Cannot swap an item with itself.' });
      return;
    }

    const [requestedProduct, offeredProduct] = await Promise.all([
      Product.findById(requestedProductId),
      Product.findById(offeredProductId),
    ]);

    if (!requestedProduct || !offeredProduct) {
      res.status(404).json({ error: 'One or both listings could not be found.' });
      return;
    }
    if (!offeredProduct.seller.equals(req.userId)) {
      res.status(403).json({ error: 'You can only offer your own active listing in a swap.' });
      return;
    }
    if (requestedProduct.seller.equals(req.userId)) {
      res.status(400).json({ error: 'You cannot propose a swap with yourself.' });
      return;
    }
    if (!requestedProduct.allowSwap) {
      res.status(400).json({ error: 'The seller has marked this item as cash-purchase only.' });
      return;
    }
    if (requestedProduct.status !== 'available' || offeredProduct.status !== 'available') {
      res.status(400).json({ error: 'Both items must be available to initiate a swap.' });
      return;
    }

    let resolvedPickup = requestedProduct.pickupLocation;
    if (pickupLocationId && isValidObjectId(pickupLocationId)) {
      const pickup = await PickupLocation.findById(pickupLocationId);
      if (pickup) resolvedPickup = pickup._id;
    }

    const swap = await SwapRequest.create({
      proposer: req.userId,
      receiver: requestedProduct.seller,
      requestedProduct: requestedProduct._id,
      offeredProduct: offeredProduct._id,
      cashAdjustment,
      pickupLocation: resolvedPickup,
      message,
      status: 'pending',
    });

    const populated = await SwapRequest.findById(swap._id)
      .populate('receiver', 'name department year hostelOrBlock ratingAverage ratingCount')
      .populate('requestedProduct', 'title price imageUrl category condition status')
      .populate('offeredProduct', 'title price imageUrl category condition status')
      .populate('pickupLocation', 'name zone timings');

    res.status(201).json({ swap: populated });
  } catch {
    res.status(500).json({ error: 'Failed to submit swap proposal.' });
  }
});

// PATCH /api/swaps/:id/status
router.patch('/:id/status', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { id } = req.params;
    if (!isValidObjectId(id)) {
      res.status(400).json({ error: 'Invalid swap ID.' });
      return;
    }

    const nextStatus = asCleanString(req.body?.status, 20);
    if (!nextStatus || !(SWAP_STATUSES as readonly string[]).includes(nextStatus)) {
      res.status(400).json({ error: 'Invalid swap status.' });
      return;
    }

    const swap = await SwapRequest.findById(id);
    if (!swap) {
      res.status(404).json({ error: 'Swap proposal not found.' });
      return;
    }

    const isProposer = swap.proposer.equals(req.userId);
    const isReceiver = swap.receiver.equals(req.userId);
    if (!isProposer && !isReceiver) {
      res.status(403).json({ error: 'You are not authorized to manage this swap.' });
      return;
    }

    const [requestedProduct, offeredProduct] = await Promise.all([
      Product.findById(swap.requestedProduct),
      Product.findById(swap.offeredProduct),
    ]);

    if (nextStatus === 'cancelled') {
      if (!isProposer) {
        res.status(403).json({ error: 'Only the proposer can cancel this swap.' });
        return;
      }
      if (!['pending', 'accepted'].includes(swap.status)) {
        res.status(400).json({ error: 'This swap can no longer be cancelled.' });
        return;
      }
      swap.status = 'cancelled';
      if (requestedProduct?.status === 'reserved') {
        requestedProduct.status = 'available';
        await requestedProduct.save();
      }
      if (offeredProduct?.status === 'reserved') {
        offeredProduct.status = 'available';
        await offeredProduct.save();
      }
    } else if (nextStatus === 'accepted') {
      if (!isReceiver || swap.status !== 'pending') {
        res.status(403).json({ error: 'Only the item owner can accept a pending swap.' });
        return;
      }
      if (requestedProduct?.status !== 'available' || offeredProduct?.status !== 'available') {
        res.status(400).json({ error: 'One of the swap items is no longer available.' });
        return;
      }
      swap.status = 'accepted';
      requestedProduct.status = 'reserved';
      offeredProduct.status = 'reserved';
      await Promise.all([requestedProduct.save(), offeredProduct.save()]);
    } else if (nextStatus === 'declined') {
      if (!isReceiver || !['pending', 'accepted'].includes(swap.status)) {
        res.status(403).json({ error: 'Only the item owner can decline this swap.' });
        return;
      }
      const wasAccepted = swap.status === 'accepted';
      swap.status = 'declined';
      if (wasAccepted) {
        if (requestedProduct?.status === 'reserved') {
          requestedProduct.status = 'available';
          await requestedProduct.save();
        }
        if (offeredProduct?.status === 'reserved') {
          offeredProduct.status = 'available';
          await offeredProduct.save();
        }
      }
    } else if (nextStatus === 'completed') {
      if (!isReceiver && !isProposer) {
        res.status(403).json({ error: 'Unauthorized.' });
        return;
      }
      if (swap.status !== 'accepted') {
        res.status(400).json({ error: 'Swap must be accepted before marking completed.' });
        return;
      }
      swap.status = 'completed';
      if (requestedProduct) {
        requestedProduct.status = 'sold';
        await requestedProduct.save();
      }
      if (offeredProduct) {
        offeredProduct.status = 'sold';
        await offeredProduct.save();
      }
    }

    await swap.save();

    const populated = await SwapRequest.findById(swap._id)
      .populate('proposer', 'name department year hostelOrBlock ratingAverage ratingCount')
      .populate('receiver', 'name department year hostelOrBlock ratingAverage ratingCount')
      .populate('requestedProduct', 'title price imageUrl category condition status')
      .populate('offeredProduct', 'title price imageUrl category condition status')
      .populate('pickupLocation', 'name zone timings');

    res.json({ swap: populated });
  } catch {
    res.status(500).json({ error: 'Failed to update swap status.' });
  }
});

export default router;
