import { Router, Response } from 'express';
import { PickupLocation } from '../models/PickupLocation';
import { Product } from '../models/Product';
import { NeedRequest } from '../models/NeedRequest';

const router = Router();

// GET /api/pickups
router.get('/', async (_req, res: Response) => {
  try {
    const [locations, productCounts, needCounts] = await Promise.all([
      PickupLocation.find({ isActive: true }).sort({ name: 1 }),
      Product.aggregate([
        { $match: { status: 'available' } },
        { $group: { _id: '$pickupLocation', count: { $sum: 1 } } },
      ]),
      NeedRequest.aggregate([
        { $match: { status: 'open', preferredPickup: { $ne: null } } },
        { $group: { _id: '$preferredPickup', count: { $sum: 1 } } },
      ]),
    ]);

    const pMap = new Map(productCounts.map((c) => [String(c._id), c.count]));
    const nMap = new Map(needCounts.map((c) => [String(c._id), c.count]));

    const enriched = locations.map((loc) => ({
      ...loc.toObject(),
      activeListingsCount: pMap.get(loc._id.toString()) || 0,
      openNeedsCount: nMap.get(loc._id.toString()) || 0,
    }));

    res.json({ pickups: enriched });
  } catch {
    res.status(500).json({ error: 'Failed to load campus pickup locations.' });
  }
});

export default router;
