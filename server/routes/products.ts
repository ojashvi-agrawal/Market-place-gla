import { Router, Response } from 'express';
import {
  Product,
  PRODUCT_CATEGORIES,
  PRODUCT_CONDITIONS,
  PRODUCT_STATUSES,
  ProductCategory,
  ProductCondition,
} from '../models/Product';
import { PickupLocation } from '../models/PickupLocation';
import { Order } from '../models/Order';
import { SwapRequest } from '../models/SwapRequest';
import { Review } from '../models/Review';
import { requireAuth, optionalAuth, AuthenticatedRequest } from '../middleware/auth';
import {
  asCleanNumber,
  asCleanString,
  escapeRegex,
  isSafeImageUrl,
  isValidObjectId,
} from '../utils/security';

const router = Router();

const DEFAULT_FALLBACK_IMAGE = '/src/assets/images/product_engineering_books_1796813506266.jpg';

// GET /api/products
router.get('/', optionalAuth, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const filter: Record<string, any> = {};

    const q = asCleanString(req.query.q, 100);
    if (q) {
      const rx = new RegExp(escapeRegex(q), 'i');
      filter.$or = [{ title: rx }, { description: rx }, { swapPreferences: rx }];
    }

    const category = asCleanString(req.query.category, 50);
    if (category && category !== 'All' && (PRODUCT_CATEGORIES as readonly string[]).includes(category)) {
      filter.category = category;
    }

    const condition = asCleanString(req.query.condition, 30);
    if (condition && condition !== 'All' && (PRODUCT_CONDITIONS as readonly string[]).includes(condition)) {
      filter.condition = condition;
    }

    const status = asCleanString(req.query.status, 20);
    if (status && status !== 'all' && (PRODUCT_STATUSES as readonly string[]).includes(status)) {
      filter.status = status;
    } else if (!req.query.mine && !req.query.sellerId) {
      filter.status = { $in: ['available', 'reserved'] };
    }

    const pickupId = asCleanString(req.query.pickupLocation, 40);
    if (pickupId && pickupId !== 'All' && isValidObjectId(pickupId)) {
      filter.pickupLocation = pickupId;
    }

    if (req.query.allowSwap === 'true') {
      filter.allowSwap = true;
    }

    const minPrice = asCleanNumber(req.query.minPrice, 0, 500000);
    const maxPrice = asCleanNumber(req.query.maxPrice, 0, 500000);
    if (minPrice !== null || maxPrice !== null) {
      filter.price = {};
      if (minPrice !== null) filter.price.$gte = minPrice;
      if (maxPrice !== null) filter.price.$lte = maxPrice;
    }

    if (req.query.mine === 'true') {
      if (!req.userId) {
        res.status(401).json({ error: 'Please sign in to view your listings.' });
        return;
      }
      filter.seller = req.userId;
    } else if (typeof req.query.sellerId === 'string' && isValidObjectId(req.query.sellerId)) {
      filter.seller = req.query.sellerId;
    }

    const sortParam = asCleanString(req.query.sort, 20);
    let sortOption: Record<string, 1 | -1> = { createdAt: -1 };
    if (sortParam === 'price_asc') sortOption = { price: 1, createdAt: -1 };
    if (sortParam === 'price_desc') sortOption = { price: -1, createdAt: -1 };

    const products = await Product.find(filter)
      .populate('seller', 'name department year hostelOrBlock ratingAverage ratingCount')
      .populate('pickupLocation', 'name zone landmarks timings safetyNote')
      .sort(sortOption)
      .limit(100);

    res.json({ products });
  } catch {
    res.status(500).json({ error: 'Failed to load marketplace listings.' });
  }
});

// GET /api/products/:id
router.get('/:id', async (req, res: Response) => {
  try {
    const { id } = req.params;
    if (!isValidObjectId(id)) {
      res.status(400).json({ error: 'Invalid product ID.' });
      return;
    }

    const product = await Product.findByIdAndUpdate(
      id,
      { $inc: { views: 1 } },
      { new: true }
    )
      .populate('seller', 'name department year hostelOrBlock bio ratingAverage ratingCount')
      .populate('pickupLocation', 'name zone landmarks timings safetyNote');

    if (!product) {
      res.status(404).json({ error: 'Listing not found.' });
      return;
    }

    const sellerReviews = await Review.find({ reviewee: product.seller._id })
      .populate('reviewer', 'name department year')
      .sort({ createdAt: -1 })
      .limit(6);

    res.json({ product, sellerReviews });
  } catch {
    res.status(500).json({ error: 'Failed to fetch product details.' });
  }
});

// POST /api/products
router.post('/', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const title = asCleanString(req.body?.title, 120);
    const description = asCleanString(req.body?.description, 2000);
    const price = asCleanNumber(req.body?.price, 0, 500000);
    const originalPrice =
      req.body?.originalPrice !== undefined && req.body?.originalPrice !== ''
        ? asCleanNumber(req.body?.originalPrice, 0, 500000)
        : undefined;
    const category = asCleanString(req.body?.category, 50);
    const condition = asCleanString(req.body?.condition, 30);
    const pickupLocationId = asCleanString(req.body?.pickupLocation, 40);
    const allowSwap = Boolean(req.body?.allowSwap);
    const swapPreferences = asCleanString(req.body?.swapPreferences, 200) || '';
    const rawImage = asCleanString(req.body?.imageUrl, 500);
    const imageUrl = rawImage && isSafeImageUrl(rawImage) ? rawImage : DEFAULT_FALLBACK_IMAGE;

    if (!title || title.length < 3) {
      res.status(400).json({ error: 'Title must be at least 3 characters.' });
      return;
    }
    if (!description || description.length < 10) {
      res.status(400).json({ error: 'Please include at least 10 characters describing the item.' });
      return;
    }
    if (price === null) {
      res.status(400).json({ error: 'Please enter a valid price.' });
      return;
    }
    if (!category || !(PRODUCT_CATEGORIES as readonly string[]).includes(category)) {
      res.status(400).json({ error: 'Please select a valid category.' });
      return;
    }
    if (!condition || !(PRODUCT_CONDITIONS as readonly string[]).includes(condition)) {
      res.status(400).json({ error: 'Please select an item condition.' });
      return;
    }
    if (!pickupLocationId || !isValidObjectId(pickupLocationId)) {
      res.status(400).json({ error: 'Please select a valid campus pickup location.' });
      return;
    }

    const pickupExists = await PickupLocation.findById(pickupLocationId);
    if (!pickupExists) {
      res.status(400).json({ error: 'Selected pickup location does not exist.' });
      return;
    }

    const product = await Product.create({
      seller: req.userId,
      title,
      description,
      price,
      originalPrice: originalPrice ?? undefined,
      category: category as ProductCategory,
      condition: condition as ProductCondition,
      imageUrl,
      pickupLocation: pickupExists._id,
      allowSwap,
      swapPreferences,
      status: 'available',
    });

    const populated = await Product.findById(product._id)
      .populate('seller', 'name department year hostelOrBlock ratingAverage ratingCount')
      .populate('pickupLocation', 'name zone landmarks timings safetyNote');

    res.status(201).json({ product: populated });
  } catch {
    res.status(500).json({ error: 'Failed to publish listing.' });
  }
});

// PUT /api/products/:id
router.put('/:id', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { id } = req.params;
    if (!isValidObjectId(id)) {
      res.status(400).json({ error: 'Invalid product ID.' });
      return;
    }

    const product = await Product.findById(id);
    if (!product) {
      res.status(404).json({ error: 'Listing not found.' });
      return;
    }

    if (!product.seller.equals(req.userId)) {
      res.status(403).json({ error: 'Only the seller can edit this listing.' });
      return;
    }

    const title = asCleanString(req.body?.title, 120);
    const description = asCleanString(req.body?.description, 2000);
    const price = req.body?.price !== undefined ? asCleanNumber(req.body?.price, 0, 500000) : null;
    const originalPrice =
      req.body?.originalPrice !== undefined && req.body?.originalPrice !== ''
        ? asCleanNumber(req.body?.originalPrice, 0, 500000)
        : undefined;
    const category = asCleanString(req.body?.category, 50);
    const condition = asCleanString(req.body?.condition, 30);
    const status = asCleanString(req.body?.status, 20);
    const pickupLocationId = asCleanString(req.body?.pickupLocation, 40);
    const rawImage = asCleanString(req.body?.imageUrl, 500);

    if (title !== null) {
      if (title.length < 3) {
        res.status(400).json({ error: 'Title must be at least 3 characters.' });
        return;
      }
      product.title = title;
    }
    if (description !== null) {
      if (description.length < 10) {
        res.status(400).json({ error: 'Description must be at least 10 characters.' });
        return;
      }
      product.description = description;
    }
    if (price !== null) product.price = price;
    if (originalPrice !== undefined && originalPrice !== null) {
      product.originalPrice = originalPrice;
    }
    if (category && (PRODUCT_CATEGORIES as readonly string[]).includes(category)) {
      product.category = category as any;
    }
    if (condition && (PRODUCT_CONDITIONS as readonly string[]).includes(condition)) {
      product.condition = condition as any;
    }
    if (status && (PRODUCT_STATUSES as readonly string[]).includes(status)) {
      product.status = status as any;
    }
    if (pickupLocationId && isValidObjectId(pickupLocationId)) {
      const pickupExists = await PickupLocation.findById(pickupLocationId);
      if (pickupExists) product.pickupLocation = pickupExists._id;
    }
    if (typeof req.body?.allowSwap === 'boolean') {
      product.allowSwap = req.body.allowSwap;
    }
    const swapPrefs = asCleanString(req.body?.swapPreferences, 200);
    if (swapPrefs !== null) {
      product.swapPreferences = swapPrefs;
    }
    if (rawImage && isSafeImageUrl(rawImage)) {
      product.imageUrl = rawImage;
    }

    await product.save();

    const populated = await Product.findById(product._id)
      .populate('seller', 'name department year hostelOrBlock ratingAverage ratingCount')
      .populate('pickupLocation', 'name zone landmarks timings safetyNote');

    res.json({ product: populated });
  } catch {
    res.status(500).json({ error: 'Failed to update listing.' });
  }
});

// DELETE /api/products/:id
router.delete('/:id', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { id } = req.params;
    if (!isValidObjectId(id)) {
      res.status(400).json({ error: 'Invalid product ID.' });
      return;
    }

    const product = await Product.findById(id);
    if (!product) {
      res.status(404).json({ error: 'Listing not found.' });
      return;
    }

    if (!product.seller.equals(req.userId)) {
      res.status(403).json({ error: 'Only the seller can delete this listing.' });
      return;
    }

    await Promise.all([
      Order.updateMany(
        { product: product._id, status: { $in: ['pending', 'accepted'] } },
        { $set: { status: 'cancelled', sellerNote: 'Listing removed by seller.' } }
      ),
      SwapRequest.updateMany(
        {
          $or: [{ requestedProduct: product._id }, { offeredProduct: product._id }],
          status: { $in: ['pending', 'accepted'] },
        },
        { $set: { status: 'cancelled' } }
      ),
      product.deleteOne(),
    ]);

    res.json({ message: 'Listing deleted successfully.' });
  } catch {
    res.status(500).json({ error: 'Failed to delete listing.' });
  }
});

export default router;
