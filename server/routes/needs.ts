import { Router, Response } from 'express';
import { NeedRequest } from '../models/NeedRequest';
import { Product, PRODUCT_CATEGORIES, ProductCategory } from '../models/Product';
import { PickupLocation } from '../models/PickupLocation';
import { requireAuth, optionalAuth, AuthenticatedRequest } from '../middleware/auth';
import {
  asCleanNumber,
  asCleanString,
  escapeRegex,
  isValidObjectId,
} from '../utils/security';

const router = Router();

// GET /api/needs
router.get('/', optionalAuth, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const filter: Record<string, any> = {};

    const q = asCleanString(req.query.q, 100);
    if (q) {
      const rx = new RegExp(escapeRegex(q), 'i');
      filter.$or = [{ title: rx }, { description: rx }];
    }

    const category = asCleanString(req.query.category, 50);
    if (category && category !== 'All' && (PRODUCT_CATEGORIES as readonly string[]).includes(category)) {
      filter.category = category;
    }

    const status = asCleanString(req.query.status, 20);
    if (status && ['open', 'fulfilled', 'closed'].includes(status)) {
      filter.status = status;
    }

    if (req.query.mine === 'true') {
      if (!req.userId) {
        res.status(401).json({ error: 'Please sign in to view your posted requests.' });
        return;
      }
      filter.requester = req.userId;
    }

    const needs = await NeedRequest.find(filter)
      .populate('requester', 'name department year hostelOrBlock ratingAverage ratingCount')
      .populate('preferredPickup', 'name zone timings')
      .populate('offers.seller', 'name department year hostelOrBlock ratingAverage ratingCount')
      .populate('offers.product', 'title price imageUrl status')
      .sort({ createdAt: -1 })
      .limit(80);

    res.json({ needs });
  } catch {
    res.status(500).json({ error: 'Failed to load need requests.' });
  }
});

// POST /api/needs
router.post('/', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const title = asCleanString(req.body?.title, 120);
    const description = asCleanString(req.body?.description, 1000);
    const category = asCleanString(req.body?.category, 50);
    const maxBudget = asCleanNumber(req.body?.maxBudget, 0, 500000);
    const urgency = asCleanString(req.body?.urgency, 30) || 'This Week';
    const preferredPickupId = asCleanString(req.body?.preferredPickup, 40);

    if (!title || title.length < 3) {
      res.status(400).json({ error: 'Title must be at least 3 characters.' });
      return;
    }
    if (!description || description.length < 8) {
      res.status(400).json({ error: 'Please describe what you need (min 8 characters).' });
      return;
    }
    if (!category || !(PRODUCT_CATEGORIES as readonly string[]).includes(category)) {
      res.status(400).json({ error: 'Please choose a valid category.' });
      return;
    }
    if (maxBudget === null) {
      res.status(400).json({ error: 'Please provide a valid maximum budget.' });
      return;
    }
    if (!['Urgent (48h)', 'This Week', 'Flexible'].includes(urgency)) {
      res.status(400).json({ error: 'Invalid urgency selection.' });
      return;
    }

    let resolvedPickup = undefined;
    if (preferredPickupId && isValidObjectId(preferredPickupId)) {
      const pickup = await PickupLocation.findById(preferredPickupId);
      if (pickup) resolvedPickup = pickup._id;
    }

    const created = await NeedRequest.create({
      requester: req.userId,
      title,
      description,
      category: category as ProductCategory,
      maxBudget,
      urgency: urgency as 'Urgent (48h)' | 'This Week' | 'Flexible',
      preferredPickup: resolvedPickup,
      status: 'open',
      offers: [],
    });

    const populated = await NeedRequest.findById(created._id)
      .populate('requester', 'name department year hostelOrBlock ratingAverage ratingCount')
      .populate('preferredPickup', 'name zone timings');

    res.status(201).json({ need: populated });
  } catch {
    res.status(500).json({ error: 'Failed to publish your request.' });
  }
});

// POST /api/needs/:id/offers
router.post('/:id/offers', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { id } = req.params;
    if (!isValidObjectId(id)) {
      res.status(400).json({ error: 'Invalid request ID.' });
      return;
    }

    const need = await NeedRequest.findById(id);
    if (!need) {
      res.status(404).json({ error: 'Need request not found.' });
      return;
    }
    if (need.status !== 'open') {
      res.status(400).json({ error: 'This need request is no longer accepting offers.' });
      return;
    }
    if (need.requester.equals(req.userId)) {
      res.status(400).json({ error: 'You cannot respond to your own need request.' });
      return;
    }

    const offerPrice = asCleanNumber(req.body?.offerPrice, 0, 500000);
    const message = asCleanString(req.body?.message, 400);
    const productId = asCleanString(req.body?.productId, 40);

    if (offerPrice === null) {
      res.status(400).json({ error: 'Please specify a valid offer price.' });
      return;
    }
    if (!message || message.length < 5) {
      res.status(400).json({ error: 'Please write a brief message about the item condition and availability.' });
      return;
    }

    let linkedProduct = undefined;
    if (productId && isValidObjectId(productId)) {
      const prod = await Product.findOne({ _id: productId, seller: req.userId });
      if (prod) linkedProduct = prod._id;
    }

    need.offers.push({
      seller: req.userId as any,
      product: linkedProduct,
      offerPrice,
      message,
      status: 'pending',
    } as any);

    await need.save();

    const populated = await NeedRequest.findById(need._id)
      .populate('requester', 'name department year hostelOrBlock ratingAverage ratingCount')
      .populate('preferredPickup', 'name zone timings')
      .populate('offers.seller', 'name department year hostelOrBlock ratingAverage ratingCount')
      .populate('offers.product', 'title price imageUrl status');

    res.status(201).json({ need: populated });
  } catch {
    res.status(500).json({ error: 'Failed to send offer.' });
  }
});

// PATCH /api/needs/:id/offers/:offerId
router.patch('/:id/offers/:offerId', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { id, offerId } = req.params;
    if (!isValidObjectId(id) || !isValidObjectId(offerId)) {
      res.status(400).json({ error: 'Invalid request or offer ID.' });
      return;
    }

    const action = asCleanString(req.body?.status, 20);
    if (action !== 'accepted' && action !== 'declined') {
      res.status(400).json({ error: 'Offer status must be accepted or declined.' });
      return;
    }

    const need = await NeedRequest.findById(id);
    if (!need) {
      res.status(404).json({ error: 'Need request not found.' });
      return;
    }
    if (!need.requester.equals(req.userId)) {
      res.status(403).json({ error: 'Only the student who posted this request can respond to offers.' });
      return;
    }

    const targetOffer = need.offers.id(offerId);
    if (!targetOffer) {
      res.status(404).json({ error: 'Offer not found.' });
      return;
    }

    targetOffer.status = action;
    if (action === 'accepted') {
      need.status = 'fulfilled';
      need.offers.forEach((offer) => {
        if (!offer._id.equals(targetOffer._id) && offer.status === 'pending') {
          offer.status = 'declined';
        }
      });
    }

    await need.save();

    const populated = await NeedRequest.findById(need._id)
      .populate('requester', 'name department year hostelOrBlock ratingAverage ratingCount')
      .populate('preferredPickup', 'name zone timings')
      .populate('offers.seller', 'name department year hostelOrBlock ratingAverage ratingCount')
      .populate('offers.product', 'title price imageUrl status');

    res.json({ need: populated });
  } catch {
    res.status(500).json({ error: 'Failed to update offer status.' });
  }
});

// PATCH /api/needs/:id/status
router.patch('/:id/status', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { id } = req.params;
    if (!isValidObjectId(id)) {
      res.status(400).json({ error: 'Invalid request ID.' });
      return;
    }

    const nextStatus = asCleanString(req.body?.status, 20);
    if (!nextStatus || !['open', 'fulfilled', 'closed'].includes(nextStatus)) {
      res.status(400).json({ error: 'Invalid status.' });
      return;
    }

    const need = await NeedRequest.findById(id);
    if (!need) {
      res.status(404).json({ error: 'Need request not found.' });
      return;
    }
    if (!need.requester.equals(req.userId)) {
      res.status(403).json({ error: 'Only the requester can update this post.' });
      return;
    }

    need.status = nextStatus as any;
    await need.save();

    const populated = await NeedRequest.findById(need._id)
      .populate('requester', 'name department year hostelOrBlock ratingAverage ratingCount')
      .populate('preferredPickup', 'name zone timings')
      .populate('offers.seller', 'name department year hostelOrBlock ratingAverage ratingCount')
      .populate('offers.product', 'title price imageUrl status');

    res.json({ need: populated });
  } catch {
    res.status(500).json({ error: 'Failed to update request status.' });
  }
});

// DELETE /api/needs/:id
router.delete('/:id', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { id } = req.params;
    if (!isValidObjectId(id)) {
      res.status(400).json({ error: 'Invalid request ID.' });
      return;
    }

    const need = await NeedRequest.findById(id);
    if (!need) {
      res.status(404).json({ error: 'Need request not found.' });
      return;
    }
    if (!need.requester.equals(req.userId)) {
      res.status(403).json({ error: 'Only the requester can delete this post.' });
      return;
    }

    await need.deleteOne();
    res.json({ message: 'Need request removed.' });
  } catch {
    res.status(500).json({ error: 'Failed to delete need request.' });
  }
});

export default router;
