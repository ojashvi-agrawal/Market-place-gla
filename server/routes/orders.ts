import { Router, Response } from 'express';
import crypto from 'crypto';
import { Order, ORDER_STATUSES } from '../models/Order';
import { Product } from '../models/Product';
import { PickupLocation } from '../models/PickupLocation';
import { Review } from '../models/Review';
import { requireAuth, AuthenticatedRequest } from '../middleware/auth';
import { asCleanString, isValidObjectId } from '../utils/security';

const router = Router();

// GET /api/orders (scoped strictly to current user's buying and selling orders)
router.get('/', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const [buying, selling, userReviews] = await Promise.all([
      Order.find({ buyer: req.userId })
        .populate('product', 'title price imageUrl category condition status')
        .populate('seller', 'name department year hostelOrBlock ratingAverage ratingCount')
        .populate('pickupLocation', 'name zone landmarks timings')
        .sort({ createdAt: -1 }),
      Order.find({ seller: req.userId })
        .populate('product', 'title price imageUrl category condition status')
        .populate('buyer', 'name department year hostelOrBlock')
        .populate('pickupLocation', 'name zone landmarks timings')
        .sort({ createdAt: -1 }),
      Review.find({ reviewer: req.userId }).select('order'),
    ]);

    const reviewedOrderIds = new Set(userReviews.map((r) => r.order.toString()));

    res.json({
      buying: buying.map((o) => ({
        ...o.toObject(),
        hasReviewed: reviewedOrderIds.has(o._id.toString()),
      })),
      selling,
    });
  } catch {
    res.status(500).json({ error: 'Failed to fetch orders.' });
  }
});

// POST /api/orders
router.post('/', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const productId = asCleanString(req.body?.productId, 40);
    const pickupLocationId = asCleanString(req.body?.pickupLocationId, 40);
    const preferredSlot = asCleanString(req.body?.preferredSlot, 100);
    const buyerNote = asCleanString(req.body?.buyerNote, 500) || '';

    if (!productId || !isValidObjectId(productId)) {
      res.status(400).json({ error: 'Invalid product selected.' });
      return;
    }
    if (!preferredSlot || preferredSlot.length < 3) {
      res.status(400).json({ error: 'Please provide a preferred campus pickup time slot.' });
      return;
    }

    const product = await Product.findById(productId);
    if (!product) {
      res.status(404).json({ error: 'Listing not found.' });
      return;
    }
    if (product.seller.equals(req.userId)) {
      res.status(400).json({ error: 'You cannot place a purchase request on your own listing.' });
      return;
    }
    if (product.status !== 'available') {
      res.status(400).json({ error: 'This item is currently reserved or already sold.' });
      return;
    }

    const duplicatePending = await Order.findOne({
      buyer: req.userId,
      product: product._id,
      status: { $in: ['pending', 'accepted', 'ready_for_pickup'] },
    });
    if (duplicatePending) {
      res.status(409).json({ error: 'You already have an active purchase request for this item.' });
      return;
    }

    let resolvedPickup = product.pickupLocation;
    if (pickupLocationId && isValidObjectId(pickupLocationId)) {
      const customPickup = await PickupLocation.findById(pickupLocationId);
      if (customPickup) resolvedPickup = customPickup._id;
    }

    const meetupCode = String(crypto.randomInt(1000, 9999));

    const order = await Order.create({
      buyer: req.userId,
      seller: product.seller,
      product: product._id,
      amount: product.price,
      pickupLocation: resolvedPickup,
      preferredSlot,
      buyerNote,
      status: 'pending',
      meetupCode,
    });

    const populated = await Order.findById(order._id)
      .populate('product', 'title price imageUrl category condition status')
      .populate('seller', 'name department year hostelOrBlock ratingAverage ratingCount')
      .populate('pickupLocation', 'name zone landmarks timings');

    res.status(201).json({ order: populated });
  } catch {
    res.status(500).json({ error: 'Failed to submit purchase request.' });
  }
});

// PATCH /api/orders/:id/status
router.patch('/:id/status', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { id } = req.params;
    if (!isValidObjectId(id)) {
      res.status(400).json({ error: 'Invalid order ID.' });
      return;
    }

    const nextStatus = asCleanString(req.body?.status, 30);
    const sellerNote = asCleanString(req.body?.sellerNote, 500);
    const meetupCodeInput = asCleanString(req.body?.meetupCode, 10);

    if (!nextStatus || !(ORDER_STATUSES as readonly string[]).includes(nextStatus)) {
      res.status(400).json({ error: 'Invalid order status.' });
      return;
    }

    const order = await Order.findById(id);
    if (!order) {
      res.status(404).json({ error: 'Order not found.' });
      return;
    }

    const isBuyer = order.buyer.equals(req.userId);
    const isSeller = order.seller.equals(req.userId);

    if (!isBuyer && !isSeller) {
      res.status(403).json({ error: 'You are not authorized to manage this order.' });
      return;
    }

    const product = await Product.findById(order.product);

    if (nextStatus === 'cancelled') {
      if (!isBuyer) {
        res.status(403).json({ error: 'Only the buyer can cancel a purchase request.' });
        return;
      }
      if (!['pending', 'accepted', 'ready_for_pickup'].includes(order.status)) {
        res.status(400).json({ error: 'This order can no longer be cancelled.' });
        return;
      }
      order.status = 'cancelled';
      if (product && product.status === 'reserved') {
        product.status = 'available';
        await product.save();
      }
    } else if (nextStatus === 'accepted') {
      if (!isSeller || order.status !== 'pending') {
        res.status(403).json({ error: 'Only the seller can accept a pending request.' });
        return;
      }
      if (!product || product.status !== 'available') {
        res.status(400).json({ error: 'Product is no longer available.' });
        return;
      }
      order.status = 'accepted';
      if (sellerNote !== null) order.sellerNote = sellerNote;
      product.status = 'reserved';
      await product.save();
    } else if (nextStatus === 'ready_for_pickup') {
      if (!isSeller || !['pending', 'accepted'].includes(order.status)) {
        res.status(403).json({ error: 'Only the seller can mark this order ready for pickup.' });
        return;
      }
      order.status = 'ready_for_pickup';
      if (sellerNote !== null) order.sellerNote = sellerNote;
      if (product && product.status === 'available') {
        product.status = 'reserved';
        await product.save();
      }
    } else if (nextStatus === 'declined') {
      if (!isSeller || !['pending', 'accepted'].includes(order.status)) {
        res.status(403).json({ error: 'Only the seller can decline this request.' });
        return;
      }
      const wasAccepted = order.status === 'accepted';
      order.status = 'declined';
      if (sellerNote !== null) order.sellerNote = sellerNote;
      if (wasAccepted && product && product.status === 'reserved') {
        product.status = 'available';
        await product.save();
      }
    } else if (nextStatus === 'completed') {
      if (!isSeller && !isBuyer) {
        res.status(403).json({ error: 'Unauthorized.' });
        return;
      }
      if (!['accepted', 'ready_for_pickup'].includes(order.status)) {
        res.status(400).json({ error: 'Order must be accepted before completing handover.' });
        return;
      }
      if (isSeller && meetupCodeInput && meetupCodeInput !== order.meetupCode) {
        res.status(400).json({ error: 'Incorrect 4-digit buyer meetup verification code.' });
        return;
      }
      order.status = 'completed';
      if (sellerNote !== null && isSeller) order.sellerNote = sellerNote;
      if (product) {
        product.status = 'sold';
        await product.save();
      }
    }

    await order.save();

    const updated = await Order.findById(order._id)
      .populate('product', 'title price imageUrl category condition status')
      .populate('buyer', 'name department year hostelOrBlock')
      .populate('seller', 'name department year hostelOrBlock ratingAverage ratingCount')
      .populate('pickupLocation', 'name zone landmarks timings');

    res.json({ order: updated });
  } catch {
    res.status(500).json({ error: 'Failed to update order status.' });
  }
});

export default router;
