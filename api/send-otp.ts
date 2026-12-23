import crypto from 'node:crypto';

interface VercelReq {
  method?: string;
  body?: {
    target?: string;
    channel?: 'email' | 'phone';
    deviceId?: string;
    deviceLabel?: string;
  };
  headers?: Record<string, string | string[] | undefined>;
}

interface VercelRes {
  status: (code: number) => VercelRes;
  json: (body: unknown) => void;
  setHeader: (name: string, value: string) => void;
}

const OTP_TTL_MS = 5 * 60 * 1000; // 5 minutes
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

function generateSixDigitOtp(): string {
  const num = crypto.randomInt(0, 1_000_000);
  return String(num).padStart(6, '0');
}

export default async function handler(req: VercelReq, res: VercelRes) {
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('X-Content-Type-Options', 'nosniff');

  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const body = typeof req.body === 'string' ? JSON.parse(req.body) : req.body || {};
  const channel = body.channel === 'email' ? 'email' : 'phone';
  const target = String(body.target || '').trim().toLowerCase();
  const deviceId = String(body.deviceId || '').trim();
  const deviceLabel = String(body.deviceLabel || 'Unrecognized Device').trim().slice(0, 80);

  if (!deviceId || deviceId.length < 16) {
    return res.status(400).json({
      error: 'Missing or invalid device fingerprint. Verification requires a bound device.',
    });
  }

  if (channel === 'email') {
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(target)) {
      return res.status(400).json({ error: 'Please enter a valid email address.' });
    }
  } else {
    const digits = target.replace(/\D/g, '');
    if (digits.length < 10) {
      return res.status(400).json({ error: 'Please enter a valid 10-digit +91 mobile number.' });
    }
  }

  const otp = generateSixDigitOtp();
  const expiresAt = Date.now() + OTP_TTL_MS;
  const nonce = crypto.randomBytes(12).toString('hex');

  // Bind the OTP hash strictly to target + channel + deviceId + expiresAt + nonce
  const otpHash = hmac(`${otp}:${target}:${channel}:${deviceId}:${expiresAt}:${nonce}`);
  const payload = Buffer.from(
    JSON.stringify({ target, channel, deviceId, expiresAt, nonce, otpHash })
  ).toString('base64url');
  const signature = hmac(payload);
  const challengeToken = `${payload}.${signature}`;

  // Optional real Email delivery via Resend when RESEND_API_KEY is configured
  let deliveryMode: 'email-sent' | 'sms-pending-provider' | 'dev-preview' = 'dev-preview';
  let deliveryNote = '';

  const resendApiKey = process.env.RESEND_API_KEY;
  const resendFrom = process.env.RESEND_FROM_EMAIL || 'FITMIND AI <onboarding@resend.dev>';

  if (channel === 'email' && resendApiKey) {
    try {
      const emailRes = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${resendApiKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          from: resendFrom,
          to: [target],
          subject: `FITMIND AI Verification Code: ${otp}`,
          html: `
            <div style="font-family:sans-serif;background:#0D1320;color:#DDE2F5;padding:24px;border-radius:12px;">
              <h2 style="margin:0 0 8px;color:#38BDF8;">FITMIND AI Security Verification</h2>
              <p style="margin:0 0 16px;color:#BDC8D1;">Use this one-time verification code only on the device that requested it:</p>
              <div style="font-size:28px;font-weight:700;letter-spacing:6px;background:#161B29;padding:16px;border-radius:8px;text-align:center;color:#FFFFFF;">${otp}</div>
              <p style="margin:16px 0 4px;font-size:12px;color:#87929A;">Bound Device: <strong>${deviceLabel}</strong> (${deviceId.slice(0, 8).toUpperCase()})</p>
              <p style="margin:0;font-size:12px;color:#87929A;">Expires in 5 minutes. Codes entered on any other device will be rejected.</p>
            </div>
          `,
        }),
      });

      if (emailRes.ok) {
        deliveryMode = 'email-sent';
        deliveryNote = `Verification email sent to ${target}. Valid only on ${deviceLabel}.`;
      } else {
        deliveryNote = `Email provider returned an error; preview code generated for this device only.`;
      }
    } catch {
      deliveryNote = `Unable to reach email provider; preview code generated for this device only.`;
    }
  } else if (channel === 'email') {
    deliveryMode = 'dev-preview';
    deliveryNote = `No RESEND_API_KEY configured on Vercel yet. Secure device-bound code generated locally for ${deviceLabel}.`;
  } else {
    deliveryMode = 'sms-pending-provider';
    deliveryNote = `No SMS gateway configured yet. Secure device-bound code generated for ${deviceLabel}.`;
  }

  return res.status(200).json({
    ok: true,
    challengeToken,
    expiresAt,
    ttlSeconds: Math.floor(OTP_TTL_MS / 1000),
    deviceFingerprint: `DEV-${deviceId.slice(0, 4).toUpperCase()}-${deviceId.slice(-4).toUpperCase()}`,
    deliveryMode,
    deliveryNote,
    // Only expose previewOtp when no external provider actually delivered it
    ...(deliveryMode !== 'email-sent' ? { previewOtp: otp } : {}),
  });
}
