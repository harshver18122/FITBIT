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

async function sendEmailOtp(
  toEmail: string,
  otp: string,
  deviceLabel: string,
  deviceFingerprint: string
): Promise<{ sent: boolean; error?: string }> {
  const resendApiKey = process.env.RESEND_API_KEY;
  if (!resendApiKey) {
    return {
      sent: false,
      error:
        'Email OTP delivery is not configured yet. Add RESEND_API_KEY in Vercel Environment Variables to send verification emails.',
    };
  }

  const resendFrom =
    process.env.RESEND_FROM_EMAIL || 'FITMIND AI <onboarding@resend.dev>';

  try {
    const emailRes = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${resendApiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from: resendFrom,
        to: [toEmail],
        subject: `Your FITMIND AI Verification Code`,
        html: `
          <div style="font-family:sans-serif;background:#090C12;color:#F1F5F9;padding:24px;border-radius:12px;">
            <h2 style="margin:0 0 8px;color:#00E5B4;">FITMIND AI Security Verification</h2>
            <p style="margin:0 0 16px;color:#94A3B8;">Enter this 6-digit verification code on the device that requested it:</p>
            <div style="font-size:30px;font-weight:700;letter-spacing:8px;background:#111622;border:1px solid #2A364F;padding:16px;border-radius:10px;text-align:center;color:#FFFFFF;">${otp}</div>
            <p style="margin:16px 0 4px;font-size:12px;color:#94A3B8;">Bound Device: <strong>${deviceLabel}</strong> (${deviceFingerprint})</p>
            <p style="margin:0;font-size:12px;color:#64748B;">Expires in 5 minutes. Never share this OTP. Codes entered on any other device will be rejected.</p>
          </div>
        `,
      }),
    });

    if (!emailRes.ok) {
      return {
        sent: false,
        error: 'Unable to send verification email right now. Please try again later.',
      };
    }

    return { sent: true };
  } catch {
    return {
      sent: false,
      error: 'Unable to reach email service right now. Please try again later.',
    };
  }
}

async function sendSmsOtp(
  rawPhone: string,
  otp: string,
  deviceFingerprint: string
): Promise<{ sent: boolean; error?: string }> {
  const digits = rawPhone.replace(/\D/g, '');
  const e164 = digits.startsWith('91') && digits.length === 12 ? `+${digits}` : `+91${digits}`;

  const twilioSid = process.env.TWILIO_ACCOUNT_SID;
  const twilioToken = process.env.TWILIO_AUTH_TOKEN;
  const twilioFrom = process.env.TWILIO_PHONE_NUMBER;

  if (twilioSid && twilioToken && twilioFrom) {
    try {
      const authHeader = Buffer.from(`${twilioSid}:${twilioToken}`).toString('base64');
      const formBody = new URLSearchParams({
        To: e164,
        From: twilioFrom,
        Body: `Your FITMIND AI verification code is ${otp}. Valid for 5 min on device ${deviceFingerprint}. Do not share.`,
      });

      const smsRes = await fetch(
        `https://api.twilio.com/2010-04-01/Accounts/${twilioSid}/Messages.json`,
        {
          method: 'POST',
          headers: {
            Authorization: `Basic ${authHeader}`,
            'Content-Type': 'application/x-www-form-urlencoded',
          },
          body: formBody.toString(),
        }
      );

      if (!smsRes.ok) {
        return {
          sent: false,
          error: 'Unable to deliver SMS OTP right now. Please check the number or try Email OTP.',
        };
      }
      return { sent: true };
    } catch {
      return {
        sent: false,
        error: 'Unable to reach SMS service right now. Please try again later.',
      };
    }
  }

  return {
    sent: false,
    error:
      'SMS OTP delivery is not configured yet. Add TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN, and TWILIO_PHONE_NUMBER in Vercel Environment Variables.',
  };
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
  const deviceFingerprint = `DEV-${deviceId.slice(0, 4).toUpperCase()}-${deviceId.slice(-4).toUpperCase()}`;

  // Deliver OTP directly via configured backend provider (NEVER return OTP in JSON)
  const delivery =
    channel === 'email'
      ? await sendEmailOtp(target, otp, deviceLabel, deviceFingerprint)
      : await sendSmsOtp(target, otp, deviceFingerprint);

  if (!delivery.sent) {
    return res.status(503).json({
      ok: false,
      error: delivery.error || 'OTP delivery service unavailable.',
    });
  }

  // Bind the OTP hash strictly to target + channel + deviceId + expiresAt + nonce
  const otpHash = hmac(`${otp}:${target}:${channel}:${deviceId}:${expiresAt}:${nonce}`);
  const payload = Buffer.from(
    JSON.stringify({ target, channel, deviceId, expiresAt, nonce, otpHash })
  ).toString('base64url');
  const signature = hmac(payload);
  const challengeToken = `${payload}.${signature}`;

  return res.status(200).json({
    ok: true,
    challengeToken,
    expiresAt,
    ttlSeconds: Math.floor(OTP_TTL_MS / 1000),
    deviceFingerprint,
    deliveryMode: channel === 'email' ? 'email-sent' : 'sms-sent',
    deliveryNote:
      channel === 'email'
        ? `Verification code sent to ${target}. Valid for 5 minutes on ${deviceLabel}.`
        : `Verification code sent via SMS to +91 ${target.replace(/\D/g, '')}. Valid for 5 minutes on ${deviceLabel}.`,
  });
}
