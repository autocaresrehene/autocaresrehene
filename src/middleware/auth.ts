import crypto from 'node:crypto';
import type { NextFunction, Request, Response } from 'express';
import { eq } from 'drizzle-orm';
import { db, users } from '../db/index.ts';

function resolveSessionSecret(): string {
  const configured = process.env['SESSION_SECRET']?.trim();
  if (configured && configured.length >= 32) {
    return configured;
  }
  if (configured && configured.length > 0) {
    console.warn(
      '[auth] SESSION_SECRET is shorter than 32 characters. Use a long random value in production.'
    );
    return configured;
  }
  console.warn(
    '[auth] SESSION_SECRET is not set. Using an ephemeral runtime secret — owner sessions will reset on restart. Set SESSION_SECRET in production.'
  );
  return crypto.randomBytes(32).toString('hex');
}

const SESSION_SECRET = resolveSessionSecret();
const SESSION_TTL_MS = 12 * 60 * 60 * 1000; // 12 hours

export interface OwnerSessionPayload {
  userId: number;
  email: string;
  role: string;
  mustChangePassword: boolean;
  authMethod: 'password';
  exp: number;
}

export interface AuthenticatedRequest extends Request {
  owner?: OwnerSessionPayload;
}

function base64UrlEncode(input: string | Buffer): string {
  return Buffer.from(input).toString('base64url');
}

function base64UrlDecode(input: string): string {
  return Buffer.from(input, 'base64url').toString('utf8');
}

export function createOwnerToken(payload: Omit<OwnerSessionPayload, 'exp'>): string {
  const fullPayload: OwnerSessionPayload = {
    ...payload,
    exp: Date.now() + SESSION_TTL_MS,
  };
  const header = base64UrlEncode(JSON.stringify({ alg: 'HS256', typ: 'JWT' }));
  const body = base64UrlEncode(JSON.stringify(fullPayload));
  const sig = crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(`${header}.${body}`)
    .digest('base64url');
  return `${header}.${body}.${sig}`;
}

export function verifyOwnerToken(token: string): OwnerSessionPayload | null {
  const parts = token.split('.');
  if (parts.length !== 3) return null;
  const [header, body, sig] = parts;
  const expected = crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(`${header}.${body}`)
    .digest('base64url');
  const sigBuf = Buffer.from(sig);
  const expBuf = Buffer.from(expected);
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
    return null;
  }
  try {
    const parsed = JSON.parse(base64UrlDecode(body)) as OwnerSessionPayload;
    if (!parsed.exp || Date.now() > parsed.exp) return null;
    if (!Number.isInteger(parsed.userId) || parsed.userId <= 0) return null;
    return parsed;
  } catch {
    return null;
  }
}

export async function requireOwnerAuth(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Unauthorized: Missing authentication token' });
    return;
  }

  const token = authHeader.slice('Bearer '.length).trim();
  if (!token) {
    res.status(401).json({ error: 'Unauthorized: Empty authentication token' });
    return;
  }

  const localSession = verifyOwnerToken(token);
  if (!localSession) {
    res.status(401).json({ error: 'Unauthorized: Invalid or expired token' });
    return;
  }

  try {
    const [dbUser] = await db
      .select()
      .from(users)
      .where(eq(users.id, localSession.userId))
      .limit(1);

    if (!dbUser || dbUser.role !== 'owner') {
      res.status(403).json({ error: 'Forbidden: Owner account not found' });
      return;
    }

    req.owner = {
      userId: dbUser.id,
      email: dbUser.email,
      role: 'owner',
      mustChangePassword: Boolean(dbUser.mustChangePassword),
      authMethod: localSession.authMethod,
      exp: localSession.exp,
    };
    next();
  } catch (err) {
    console.error('Owner token DB check failed:', err);
    res.status(503).json({ error: 'Authentication verification temporarily unavailable' });
  }
}
