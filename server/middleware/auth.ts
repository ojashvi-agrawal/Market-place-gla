import { Request, Response, NextFunction } from 'express';
import { User, IUser } from '../models/User';
import { verifyAccessToken, isValidObjectId } from '../utils/security';

export interface AuthenticatedRequest extends Request {
  userId?: string;
  currentUser?: IUser;
}

function extractBearerToken(req: Request): string | null {
  const authHeader = req.headers.authorization;
  if (!authHeader || typeof authHeader !== 'string') return null;
  if (!authHeader.startsWith('Bearer ')) return null;
  const token = authHeader.slice(7).trim();
  return token || null;
}

export async function requireAuth(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const token = extractBearerToken(req);
    if (!token) {
      res.status(401).json({ error: 'Authentication required. Please sign in.' });
      return;
    }

    const payload = verifyAccessToken(token);
    if (!isValidObjectId(payload.sub)) {
      res.status(401).json({ error: 'Invalid session token.' });
      return;
    }

    const user = await User.findById(payload.sub);
    if (!user || user.tokenVersion !== payload.tv) {
      res.status(401).json({ error: 'Session expired or logged out. Please sign in again.' });
      return;
    }

    req.userId = user._id.toString();
    req.currentUser = user;
    next();
  } catch {
    res.status(401).json({ error: 'Invalid or expired session. Please sign in again.' });
  }
}

export async function optionalAuth(
  req: AuthenticatedRequest,
  _res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const token = extractBearerToken(req);
    if (!token) {
      next();
      return;
    }
    const payload = verifyAccessToken(token);
    if (isValidObjectId(payload.sub)) {
      const user = await User.findById(payload.sub);
      if (user && user.tokenVersion === payload.tv) {
        req.userId = user._id.toString();
        req.currentUser = user;
      }
    }
  } catch {
    // Unauthenticated fallback allowed
  }
  next();
}
