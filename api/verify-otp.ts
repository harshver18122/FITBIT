import crypto from 'node:crypto';

interface VercelReq {
  method?: string;
  body?: {
    otp?: string;
    target?: string;
    channel?: 'email' | 'phone';
    deviceId?: string;
    challengeToken?: string;
  };
}

interface VercelRes {
  status: (code: number) => VercelRes;
  json: (body: unknown) => void;
  setHeader: (name: string, value: string) => void;
}

const SECRET =
  process.env.OTP_SECRET ||
  process.env.AUTH_SECRET ||
  crypto
    .createHash('sha256')
    .update(process.env.VERCEL_PROJECT_ID || 'fitmind-ai-device-otp-secret')
    .digest('hex');

function hmac(value: string): string {
  return crypto.createHmac('sha256', SECRET).update(value).digest('hex');
}

function safeEqual(a: string, b: string): boolean {
  const bufA = Buffer.from(a);
  const bufB = Buffer.from(b);
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

export default async function handler(req: VercelReq, res: VercelRes) {
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('X-Content-Type-Options', 'nosniff');

  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const body = typeof req.body === 'string' ? JSON.parse(req.body) : req.body || {};
  const otp = String(body.otp || '').replace(/\D/g, '');
  const channel = body.channel === 'email' ? 'email' : 'phone';
  const target = String(body.target || '').trim().toLowerCase();
  const deviceId = String(body.deviceId || '').trim();
  const challengeToken = String(body.challengeToken || '');

  if (otp.length !== 6) {
    return res.status(400).json({ error: 'Please enter all 6 digits to verify.' });
  }

  if (!challengeToken.includes('.')) {
    return res.status(400).json({ error: 'Invalid or missing verification challenge.' });
  }

  const [payload, providedSig] = challengeToken.split('.');
  const expectedSig = hmac(payload);

  if (!safeEqual(providedSig, expectedSig)) {
    return res.status(403).json({
      error: 'Verification token signature check failed. Please request a new code.',
    });
  }

  let decoded: {
    target: string;
    channel: string;
    deviceId: string;
    expiresAt: number;
    nonce: string;
    otpHash: string;
  };

  try {
    decoded = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8'));
  } catch {
    return res.status(400).json({ error: 'Malformed verification challenge.' });
  }

  if (Date.now() > decoded.expiresAt) {
    return res.status(410).json({
      error: 'This verification code has expired. Please request a new code.',
    });
  }

  if (!deviceId || decoded.deviceId !== deviceId) {
    return res.status(403).json({
      error:
        'Device mismatch blocked: this OTP can only be verified on the exact device that requested it.',
    });
  }

  if (decoded.target !== target || decoded.channel !== channel) {
    return res.status(403).json({
      error: 'Verification target mismatch. Please request a fresh code.',
    });
  }

  const expectedOtpHash = hmac(
    `${otp}:${decoded.target}:${decoded.channel}:${decoded.deviceId}:${decoded.expiresAt}:${decoded.nonce}`
  );

  if (!safeEqual(decoded.otpHash, expectedOtpHash)) {
    return res.status(401).json({
      error: 'Incorrect 6-digit verification code. Please check and try again.',
    });
  }

  return res.status(200).json({
    ok: true,
    verifiedAt: new Date().toISOString(),
    deviceFingerprint: `DEV-${deviceId.slice(0, 4).toUpperCase()}-${deviceId.slice(-4).toUpperCase()}`,
  });
}
