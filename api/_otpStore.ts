import crypto from 'node:crypto';

export interface ActiveOtpEntry {
  nonce: string;
  expiresAt: number;
  attempts: number;
  issuedAt: number;
  used: boolean;
}

export interface RateBucket {
  timestamps: number[];
}

export const OTP_TTL_MS = 5 * 60 * 1000; // 5 minutes
export const RESEND_COOLDOWN_MS = 60 * 1000; // 60 seconds
export const MAX_VERIFY_ATTEMPTS = 5;
export const MAX_SENDS_PER_WINDOW = 5;
export const RATE_WINDOW_MS = 15 * 60 * 1000; // 15 minutes

// Module-scoped maps persist across warm serverless invocations in Vercel Functions.
// Combined with HMAC-signed challenge tokens, this ensures previous OTPs are invalidated
// when a new one is requested, enforces cooldowns, rate limits, and blocks brute force.
const activeChallenges = new Map<string, ActiveOtpEntry>();
const sendRateLimits = new Map<string, RateBucket>();

export function getOtpSecret(): string {
  return (
    process.env.OTP_SECRET ||
    process.env.AUTH_SECRET ||
    crypto
      .createHash('sha256')
      .update(process.env.VERCEL_PROJECT_ID || 'fitmind-ai-device-otp-secret')
      .digest('hex')
  );
}

export function hmac(value: string): string {
  return crypto.createHmac('sha256', getOtpSecret()).update(value).digest('hex');
}

export function safeEqual(a: string, b: string): boolean {
  const bufA = Buffer.from(a);
  const bufB = Buffer.from(b);
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

export function makeChallengeKey(
  channel: 'email' | 'phone',
  target: string,
  deviceId: string
): string {
  return `${channel}:${target.toLowerCase()}:${deviceId}`;
}

export function checkSendRateAndCooldown(
  key: string,
  now: number = Date.now()
): { allowed: true } | { allowed: false; retryAfterSec: number; reason: 'cooldown' | 'rate_limit' } {
  const existing = activeChallenges.get(key);
  if (existing && now - existing.issuedAt < RESEND_COOLDOWN_MS) {
    const retryAfterSec = Math.ceil((RESEND_COOLDOWN_MS - (now - existing.issuedAt)) / 1000);
    return { allowed: false, retryAfterSec, reason: 'cooldown' };
  }

  const bucket = sendRateLimits.get(key) || { timestamps: [] };
  const recent = bucket.timestamps.filter((ts) => now - ts < RATE_WINDOW_MS);
  if (recent.length >= MAX_SENDS_PER_WINDOW) {
    const oldest = recent[0];
    const retryAfterSec = Math.max(1, Math.ceil((RATE_WINDOW_MS - (now - oldest)) / 1000));
    sendRateLimits.set(key, { timestamps: recent });
    return { allowed: false, retryAfterSec, reason: 'rate_limit' };
  }

  return { allowed: true };
}

/**
 * Registers a newly issued OTP nonce, automatically invalidating any previously
 * generated OTP for the same (channel, target, deviceId).
 */
export function registerNewOtpChallenge(
  key: string,
  nonce: string,
  expiresAt: number,
  now: number = Date.now()
): void {
  activeChallenges.set(key, {
    nonce,
    expiresAt,
    attempts: 0,
    issuedAt: now,
    used: false,
  });

  const bucket = sendRateLimits.get(key) || { timestamps: [] };
  const recent = bucket.timestamps.filter((ts) => now - ts < RATE_WINDOW_MS);
  recent.push(now);
  sendRateLimits.set(key, { timestamps: recent });
}

export function validateAndConsumeOtpAttempt(
  key: string,
  nonce: string,
  now: number = Date.now()
):
  | { ok: true; entry: ActiveOtpEntry | null }
  | { ok: false; status: number; error: string } {
  const entry = activeChallenges.get(key);

  // If no entry is in memory (e.g. cold serverless container), fall back to HMAC+TTL check.
  if (!entry) {
    return { ok: true, entry: null };
  }

  if (entry.nonce !== nonce) {
    return {
      ok: false,
      status: 409,
      error: 'This OTP has been invalidated because a newer code was requested. Please use the latest code.',
    };
  }

  if (entry.used) {
    return {
      ok: false,
      status: 409,
      error: 'This verification code has already been used. Please request a new OTP.',
    };
  }

  if (now > entry.expiresAt) {
    activeChallenges.delete(key);
    return {
      ok: false,
      status: 410,
      error: 'This verification code has expired. Please request a new code.',
    };
  }

  if (entry.attempts >= MAX_VERIFY_ATTEMPTS) {
    return {
      ok: false,
      status: 429,
      error: 'Too many incorrect attempts. Please wait and request a new OTP.',
    };
  }

  return { ok: true, entry };
}

export function recordFailedVerifyAttempt(key: string, nonce: string): number {
  const entry = activeChallenges.get(key);
  if (!entry || entry.nonce !== nonce) {
    return 0;
  }
  entry.attempts += 1;
  activeChallenges.set(key, entry);
  return Math.max(0, MAX_VERIFY_ATTEMPTS - entry.attempts);
}

export function markOtpVerified(key: string, nonce: string): void {
  const entry = activeChallenges.get(key);
  if (entry && entry.nonce === nonce) {
    entry.used = true;
    activeChallenges.set(key, entry);
  }
}
