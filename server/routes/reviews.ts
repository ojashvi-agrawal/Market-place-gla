import { Router, Response } from 'express';
import { Review } from '../models/Review';
import { Order } from '../models/Order';
import { User } from '../models/User';
import { requireAuth, AuthenticatedRequest } from '../middleware/auth';
import { asCleanNumber, asCleanString, isValidObjectId } from '../utils/security';

const router = Router();

const ALLOWED_TAGS = ['Punctual', 'Item as Described', 'Fair Price', 'Helpful Student', 'Safe Meetup'];

// GET /api/reviews/seller/:sellerId
router.get('/seller/:sellerId', async (req, res: Response) => {
  try {
    const { sellerId } = req.params;
    if (!isValidObjectId(sellerId)) {
      res.status(400).json({ error: 'Invalid seller ID.' });
      return;
    }

    const reviews = await Review.find({ reviewee: sellerId })
      .populate('reviewer', 'name department year')
      .populate('product', 'title price imageUrl')
      .sort({ createdAt: -1 })
      .limit(40);

    res.json({ reviews });
  } catch {
    res.status(500).json({ error: 'Failed to load seller reviews.' });
  }
});

// GET /api/reviews/recent
router.get('/recent', async (_req, res: Response) => {
  try {
    const reviews = await Review.find()
      .populate('reviewer', 'name department year')
      .populate('reviewee', 'name department year ratingAverage ratingCount')
      .populate('product', 'title price')
      .sort({ createdAt: -1 })
      .limit(12);
    res.json({ reviews });
  } catch {
    res.status(500).json({ error: 'Failed to load recent reviews.' });
  }
});

// POST /api/reviews
router.post('/', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const orderId = asCleanString(req.body?.orderId, 40);
    const rating = asCleanNumber(req.body?.rating, 1, 5);
    const comment = asCleanString(req.body?.comment, 600);
    const rawTags = Array.isArray(req.body?.tags) ? req.body.tags : [];
    const tags = rawTags
      .filter((t: unknown): t is string => typeof t === 'string' && ALLOWED_TAGS.includes(t))
      .slice(0, 4);

    if (!orderId || !isValidObjectId(orderId)) {
      res.status(400).json({ error: 'Invalid order reference.' });
      return;
    }
    if (rating === null || !Number.isInteger(rating)) {
      res.status(400).json({ error: 'Please select a star rating from 1 to 5.' });
      return;
    }
    if (!comment || comment.length < 4) {
      res.status(400).json({ error: 'Please write at least 4 characters in your review.' });
      return;
    }

    const order = await Order.findById(orderId);
    if (!order) {
      res.status(404).json({ error: 'Order not found.' });
      return;
    }
    if (!order.buyer.equals(req.userId)) {
      res.status(403).json({ error: 'Only the verified buyer can review this completed order.' });
      return;
    }
    if (order.status !== 'completed') {
      res.status(400).json({ error: 'You can submit a verified review once the handover is completed.' });
      return;
    }

    const existing = await Review.findOne({ order: order._id });
    if (existing) {
      res.status(409).json({ error: 'You have already reviewed this order.' });
      return;
    }

    const review = await Review.create({
      reviewer: req.userId,
      reviewee: order.seller,
      order: order._id,
      product: order.product,
      rating,
      comment,
      tags,
    });

    // Recalculate seller's aggregate trust rating in MongoDB
    const stats = await Review.aggregate([
      { $match: { reviewee: order.seller } },
      { $group: { _id: '$reviewee', avg: { $avg: '$rating' }, count: { $sum: 1 } } },
    ]);

    if (stats.length > 0) {
      await User.findByIdAndUpdate(order.seller, {
        ratingAverage: Math.round(stats[0].avg * 10) / 10,
        ratingCount: stats[0].count,
      });
    }

    const populated = await Review.findById(review._id)
      .populate('reviewer', 'name department year')
      .populate('reviewee', 'name department year ratingAverage ratingCount')
      .populate('product', 'title price');

    res.status(201).json({ review: populated });
  } catch {
    res.status(500).json({ error: 'Failed to submit review.' });
  }
});

export default router;
