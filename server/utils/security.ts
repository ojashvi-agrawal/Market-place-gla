import crypto from 'crypto';
import jwt from 'jsonwebtoken';
import mongoose from 'mongoose';

const RUNTIME_JWT_SECRET = process.env.JWT_SECRET?.trim() || crypto.randomBytes(32).toString('hex');

export interface AuthTokenPayload {
  sub: string;
  tv: number;
  iat?: number;
  exp?: number;
}

export function signAccessToken(userId: string, tokenVersion: number): string {
  return jwt.sign({ sub: userId, tv: tokenVersion }, RUNTIME_JWT_SECRET, {
    expiresIn: '12h',
  });
}

export function verifyAccessToken(token: string): AuthTokenPayload {
  const decoded = jwt.verify(token, RUNTIME_JWT_SECRET);
  if (typeof decoded === 'string' || !decoded.sub || typeof decoded.tv !== 'number') {
    throw new Error('Invalid token payload');
  }
  return {
    sub: String(decoded.sub),
    tv: decoded.tv,
    iat: decoded.iat,
    exp: decoded.exp,
  };
}

export function isValidObjectId(id: unknown): id is string {
  return typeof id === 'string' && mongoose.Types.ObjectId.isValid(id);
}

export function asCleanString(value: unknown, maxLen = 500): string | null {
  if (typeof value !== 'string') return null;
  const trimmed = value.trim();
  if (trimmed.length > maxLen) return trimmed.slice(0, maxLen);
  return trimmed;
}

export function asCleanNumber(value: unknown, min = 0, max = 1000000): number | null {
  if (typeof value === 'number' && Number.isFinite(value)) {
    if (value < min || value > max) return null;
    return value;
  }
  if (typeof value === 'string' && value.trim() !== '') {
    const parsed = Number(value);
    if (Number.isFinite(parsed) && parsed >= min && parsed <= max) {
      return parsed;
    }
  }
  return null;
}

export function isSafeImageUrl(url: unknown): url is string {
  if (typeof url !== 'string') return false;
  const trimmed = url.trim();
  if (!trimmed) return false;
  if (trimmed.startsWith('/src/assets/')) return true;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

export function escapeRegex(text: string): string {
  return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}
