import {
  hmac,
  makeChallengeKey,
  markOtpVerified,
  recordFailedVerifyAttempt,
  safeEqual,
  validateAndConsumeOtpAttempt,
} from './_otpStore.js';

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

export default async function handler(req: VercelReq, res: VercelRes) {
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('X-Content-Type-Options', 'nosniff');

  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  let body: NonNullable<VercelReq['body']> = {};
  try {
    body = typeof req.body === 'string' ? JSON.parse(req.body) : req.body || {};
  } catch {
    return res.status(400).json({ error: 'Invalid JSON request body.' });
  }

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

  const challengeKey = makeChallengeKey(channel, decoded.target, decoded.deviceId);
  const storeCheck = validateAndConsumeOtpAttempt(challengeKey, decoded.nonce);
  if ('status' in storeCheck) {
    return res.status(storeCheck.status).json({ error: storeCheck.error });
  }

  const expectedOtpHash = hmac(
    `${otp}:${decoded.target}:${decoded.channel}:${decoded.deviceId}:${decoded.expiresAt}:${decoded.nonce}`
  );

  if (!safeEqual(decoded.otpHash, expectedOtpHash)) {
    const remaining = recordFailedVerifyAttempt(challengeKey, decoded.nonce);
    return res.status(401).json({
      error:
        remaining > 0
          ? `Incorrect 6-digit verification code. ${remaining} attempt${remaining === 1 ? '' : 's'} left.`
          : 'Incorrect verification code. Maximum attempts reached — please request a new OTP.',
      attemptsRemaining: remaining,
    });
  }

  markOtpVerified(challengeKey, decoded.nonce);

  return res.status(200).json({
    ok: true,
    verifiedAt: new Date().toISOString(),
    emailVerified: channel === 'email',
    phoneVerified: channel === 'phone',
    deviceFingerprint: `DEV-${deviceId.slice(0, 4).toUpperCase()}-${deviceId.slice(-4).toUpperCase()}`,
  });
}
