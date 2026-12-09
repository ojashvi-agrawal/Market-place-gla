import { Router, Response } from 'express';
import bcrypt from 'bcryptjs';
import { User } from '../models/User';
import { Product } from '../models/Product';
import { Review } from '../models/Review';
import { requireAuth, AuthenticatedRequest } from '../middleware/auth';
import {
  asCleanString,
  isValidObjectId,
  signAccessToken,
} from '../utils/security';

const router = Router();

function serializePrivateUser(user: any) {
  return {
    id: user._id.toString(),
    name: user.name,
    email: user.email,
    universityId: user.universityId || '',
    department: user.department || '',
    year: user.year || '',
    hostelOrBlock: user.hostelOrBlock || '',
    phone: user.phone || '',
    bio: user.bio || '',
    ratingAverage: user.ratingAverage || 0,
    ratingCount: user.ratingCount || 0,
    createdAt: user.createdAt,
  };
}

export function serializePublicUser(user: any) {
  if (!user) return null;
  return {
    id: user._id.toString(),
    name: user.name,
    department: user.department || '',
    year: user.year || '',
    hostelOrBlock: user.hostelOrBlock || '',
    bio: user.bio || '',
    ratingAverage: user.ratingAverage || 0,
    ratingCount: user.ratingCount || 0,
  };
}

// POST /api/auth/register
router.post('/auth/register', async (req, res: Response) => {
  try {
    const name = asCleanString(req.body?.name, 80);
    const emailRaw = asCleanString(req.body?.email, 120);
    const password = typeof req.body?.password === 'string' ? req.body.password : '';
    const universityId = asCleanString(req.body?.universityId, 30) || '';
    const department = asCleanString(req.body?.department, 60) || 'B.Tech CSE';
    const year = asCleanString(req.body?.year, 30) || '2nd Year';
    const hostelOrBlock = asCleanString(req.body?.hostelOrBlock, 60) || 'Day Scholar';
    const phone = asCleanString(req.body?.phone, 20) || '';

    if (!name || name.length < 2) {
      res.status(400).json({ error: 'Full name must be at least 2 characters.' });
      return;
    }

    const email = emailRaw?.toLowerCase() || '';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      res.status(400).json({ error: 'Please enter a valid student email address.' });
      return;
    }

    if (password.length < 6 || password.length > 128) {
      res.status(400).json({ error: 'Password must be between 6 and 128 characters.' });
      return;
    }

    const existing = await User.findOne({ email });
    if (existing) {
      res.status(409).json({ error: 'An account with this email already exists. Please sign in.' });
      return;
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const user = await User.create({
      name,
      email,
      passwordHash,
      universityId,
      department,
      year,
      hostelOrBlock,
      phone,
    });

    const token = signAccessToken(user._id.toString(), user.tokenVersion);
    res.status(201).json({
      token,
      user: serializePrivateUser(user),
    });
  } catch (err: any) {
    if (err?.code === 11000) {
      res.status(409).json({ error: 'An account with this email already exists.' });
      return;
    }
    res.status(500).json({ error: 'Failed to create account. Please try again.' });
  }
});

// POST /api/auth/login
router.post('/auth/login', async (req, res: Response) => {
  try {
    const emailRaw = asCleanString(req.body?.email, 120);
    const password = typeof req.body?.password === 'string' ? req.body.password : '';

    if (!emailRaw || !password) {
      res.status(400).json({ error: 'Email and password are required.' });
      return;
    }

    const email = emailRaw.toLowerCase();
    const user = await User.findOne({ email }).select('+passwordHash');
    if (!user) {
      res.status(401).json({ error: 'Invalid email or password.' });
      return;
    }

    const isMatch = await bcrypt.compare(password, user.passwordHash);
    if (!isMatch) {
      res.status(401).json({ error: 'Invalid email or password.' });
      return;
    }

    const token = signAccessToken(user._id.toString(), user.tokenVersion);
    res.json({
      token,
      user: serializePrivateUser(user),
    });
  } catch {
    res.status(500).json({ error: 'Login failed. Please try again.' });
  }
});

// POST /api/auth/logout
router.post('/auth/logout', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
  try {
    if (req.currentUser) {
      req.currentUser.tokenVersion += 1;
      await req.currentUser.save();
    }
    res.json({ message: 'Signed out securely.' });
  } catch {
    res.status(500).json({ error: 'Failed to log out cleanly.' });
  }
});

// GET /api/auth/me
router.get('/auth/me', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
  res.json({ user: serializePrivateUser(req.currentUser) });
});

// PATCH /api/auth/me
router.patch('/auth/me', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const user = req.currentUser!;
    const name = asCleanString(req.body?.name, 80);
    const universityId = asCleanString(req.body?.universityId, 30);
    const department = asCleanString(req.body?.department, 60);
    const year = asCleanString(req.body?.year, 30);
    const hostelOrBlock = asCleanString(req.body?.hostelOrBlock, 60);
    const phone = asCleanString(req.body?.phone, 20);
    const bio = asCleanString(req.body?.bio, 300);

    if (name !== null) {
      if (name.length < 2) {
        res.status(400).json({ error: 'Name must be at least 2 characters.' });
        return;
      }
      user.name = name;
    }
    if (universityId !== null) user.universityId = universityId;
    if (department !== null) user.department = department;
    if (year !== null) user.year = year;
    if (hostelOrBlock !== null) user.hostelOrBlock = hostelOrBlock;
    if (phone !== null) user.phone = phone;
    if (bio !== null) user.bio = bio;

    await user.save();
    res.json({ user: serializePrivateUser(user) });
  } catch {
    res.status(500).json({ error: 'Failed to update profile.' });
  }
});

// GET /api/users/:id/public
router.get('/users/:id/public', async (req, res: Response) => {
  try {
    const { id } = req.params;
    if (!isValidObjectId(id)) {
      res.status(400).json({ error: 'Invalid user ID.' });
      return;
    }

    const user = await User.findById(id);
    if (!user) {
      res.status(404).json({ error: 'Student profile not found.' });
      return;
    }

    const [listings, reviews] = await Promise.all([
      Product.find({ seller: user._id, status: { $ne: 'sold' } })
        .populate('pickupLocation', 'name zone')
        .sort({ createdAt: -1 })
        .limit(12),
      Review.find({ reviewee: user._id })
        .populate('reviewer', 'name department year')
        .populate('product', 'title')
        .sort({ createdAt: -1 })
        .limit(12),
    ]);

    res.json({
      profile: serializePublicUser(user),
      listings,
      reviews,
    });
  } catch {
    res.status(500).json({ error: 'Failed to load student profile.' });
  }
});

export default router;
