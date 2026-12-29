import crypto from 'node:crypto';
import nodemailer from 'nodemailer';
import {
  checkSendRateAndCooldown,
  hmac,
  makeChallengeKey,
  OTP_TTL_MS,
  registerNewOtpChallenge,
  RESEND_COOLDOWN_MS,
} from './_otpStore.js';

interface VercelReq {
  method?: string;
  body?: {
    target?: string;
    channel?: 'email' | 'phone';
    deviceId?: string;
    deviceLabel?: string;
    name?: string;
  };
  headers?: Record<string, string | string[] | undefined>;
}

interface VercelRes {
  status: (code: number) => VercelRes;
  json: (body: unknown) => void;
  setHeader: (name: string, value: string) => void;
}

function generateSixDigitOtp(): string {
  return String(crypto.randomInt(0, 1_000_000)).padStart(6, '0');
}

function escapeHtml(input: string): string {
  return input
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

async function sendEmailOtp(
  toEmail: string,
  otp: string,
  deviceLabel: string,
  deviceFingerprint: string,
  recipientName?: string
): Promise<{ sent: boolean; statusCode?: number; error?: string }> {
  const gmailUser = process.env.GMAIL_USER?.trim();
  const gmailAppPassword = process.env.GMAIL_APP_PASSWORD?.replace(/\s+/g, '');
  const resendApiKey = process.env.RESEND_API_KEY;

  if ((!gmailUser || !gmailAppPassword) && !resendApiKey) {
    return {
      sent: false,
      statusCode: 503,
      error:
        'Email OTP delivery is not configured yet. Add GMAIL_USER and GMAIL_APP_PASSWORD (free, any email) or RESEND_API_KEY in Vercel Environment Variables.',
    };
  }

  const resendFrom =
    process.env.RESEND_FROM_EMAIL || 'FITMIND AI <onboarding@resend.dev>';
  const safeName = recipientName ? escapeHtml(recipientName.trim().slice(0, 60)) : '';
  const safeDeviceLabel = escapeHtml(deviceLabel);

  const html = `
<!DOCTYPE html>
<html lang="en">
  <body style="margin:0;padding:24px;background:#090C12;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;color:#F1F5F9;">
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:480px;margin:0 auto;background:#111622;border:1px solid #2A364F;border-radius:16px;overflow:hidden;">
      <tr>
        <td style="padding:24px 28px 16px;border-bottom:1px solid #2A364F;">
          <table role="presentation" cellspacing="0" cellpadding="0">
            <tr>
              <td style="width:32px;height:32px;background:#00D4AA;color:#03201A;font-weight:700;font-size:16px;text-align:center;border-radius:8px;">F</td>
              <td style="padding-left:10px;font-size:16px;font-weight:700;letter-spacing:0.3px;color:#F1F5F9;">FITMIND AI</td>
            </tr>
          </table>
        </td>
      </tr>
      <tr>
        <td style="padding:28px;">
          <h1 style="margin:0 0 8px;font-size:20px;font-weight:700;color:#FFFFFF;">Verify your email address</h1>
          <p style="margin:0 0 20px;font-size:14px;line-height:1.5;color:#94A3B8;">
            ${safeName ? `Hi ${safeName}, enter` : 'Enter'} this one-time verification code to complete your FITMIND AI verification.
          </p>
          <div style="margin:0 0 20px;padding:18px;background:#090C12;border:1px solid #00D4AA;border-radius:12px;text-align:center;">
            <span style="font-family:'SFMono-Regular',Consolas,'Liberation Mono',Menlo,monospace;font-size:32px;font-weight:700;letter-spacing:10px;color:#00E5B4;">${otp}</span>
          </div>
          <p style="margin:0 0 8px;font-size:13px;color:#94A3B8;">
            This code expires in <strong style="color:#F1F5F9;">5 minutes</strong> and replaces any previous code requested for this account.
          </p>
          <p style="margin:0 0 20px;font-size:12px;color:#64748B;">
            Bound device: <strong style="color:#CBD5E1;">${safeDeviceLabel}</strong> (${deviceFingerprint})
          </p>
          <div style="padding:12px 14px;background:#171E2E;border-radius:8px;font-size:12px;line-height:1.45;color:#94A3B8;">
            Security notice: Never share this code with anyone. Codes entered on any other device will be automatically rejected.
          </div>
        </td>
      </tr>
      <tr>
        <td style="padding:16px 28px;border-top:1px solid #2A364F;font-size:11px;color:#64748B;">
          If you did not request this verification email, you can safely ignore it.
        </td>
      </tr>
    </table>
  </body>
</html>`.trim();

  const text = [
    'FITMIND AI — Email Verification',
    '',
    `Your 6-digit verification code is: ${otp}`,
    '',
    'This code expires in 5 minutes and invalidates any previously requested OTP.',
    `Bound device: ${deviceLabel} (${deviceFingerprint})`,
    '',
    'Never share this code with anyone. If you did not request this, ignore this email.',
  ].join('\n');

  // 1. Free Gmail SMTP (works for ANY recipient email with no custom domain required)
  if (gmailUser && gmailAppPassword) {
    try {
      const transporter = nodemailer.createTransport({
        service: 'gmail',
        auth: {
          user: gmailUser,
          pass: gmailAppPassword,
        },
      });

      await transporter.sendMail({
        from: `FITMIND AI <${gmailUser}>`,
        to: toEmail,
        subject: 'Your FITMIND AI Verification Code',
        html,
        text,
      });

      return { sent: true };
    } catch {
      return {
        sent: false,
        statusCode: 502,
        error:
          'Unable to send verification email via Gmail SMTP. Check GMAIL_USER and your 16-character GMAIL_APP_PASSWORD in Vercel Environment Variables.',
      };
    }
  }

  // 2. Fallback to Resend API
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
        subject: 'Your FITMIND AI Verification Code',
        html,
        text,
      }),
    });

    if (!emailRes.ok) {
      let providerMessage = 'Unable to send verification email right now. Please try again later.';
      try {
        const errJson = (await emailRes.json()) as { message?: string };
        if (errJson?.message && /domain|verify|from/i.test(errJson.message)) {
          providerMessage =
            'Email sender domain is not verified in Resend. Verify your domain or use onboarding@resend.dev for your own account email.';
        }
      } catch {
        // Keep generic message
      }
      return {
        sent: false,
        statusCode: 502,
        error: providerMessage,
      };
    }

    return { sent: true };
  } catch {
    return {
      sent: false,
      statusCode: 502,
      error: 'Unable to reach Resend email service right now. Please try again later.',
    };
  }
}

async function sendSmsOtp(
  rawPhone: string,
  otp: string,
  deviceFingerprint: string
): Promise<{ sent: boolean; statusCode?: number; error?: string }> {
  const digits = rawPhone.replace(/\D/g, '');
  const e164 = digits.startsWith('91') && digits.length === 12 ? `+${digits}` : `+91${digits}`;

  const twilioSid = process.env.TWILIO_ACCOUNT_SID;
  const twilioAuthUser = process.env.TWILIO_API_KEY_SID || twilioSid;
  const twilioAuthPass =
    process.env.TWILIO_API_KEY_SECRET || process.env.TWILIO_AUTH_TOKEN;
  const twilioFrom = process.env.TWILIO_PHONE_NUMBER;

  if (!twilioSid || !twilioAuthUser || !twilioAuthPass || !twilioFrom) {
    return {
      sent: false,
      statusCode: 503,
      error:
        'SMS OTP delivery is not configured yet. Add TWILIO_ACCOUNT_SID, TWILIO_API_KEY_SID/TWILIO_API_KEY_SECRET (or TWILIO_AUTH_TOKEN), and TWILIO_PHONE_NUMBER in Vercel Environment Variables.',
    };
  }

  try {
    const authHeader = Buffer.from(`${twilioAuthUser}:${twilioAuthPass}`).toString('base64');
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
        statusCode: 502,
        error: 'Unable to deliver SMS OTP right now. Please check the number or use Email OTP.',
      };
    }
    return { sent: true };
  } catch {
    return {
      sent: false,
      statusCode: 502,
      error: 'Unable to reach SMS service right now. Please try again later.',
    };
  }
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

  const channel = body.channel === 'email' ? 'email' : 'phone';
  const target = String(body.target || '').trim().toLowerCase();
  const deviceId = String(body.deviceId || '').trim();
  const deviceLabel = String(body.deviceLabel || 'Unrecognized Device').trim().slice(0, 80);
  const recipientName = body.name ? String(body.name).trim().slice(0, 60) : undefined;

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

  const challengeKey = makeChallengeKey(channel, target, deviceId);
  const rateCheck = checkSendRateAndCooldown(challengeKey);
  if ('retryAfterSec' in rateCheck) {
    res.setHeader('Retry-After', String(rateCheck.retryAfterSec));
    return res.status(429).json({
      ok: false,
      reason: rateCheck.reason,
      retryAfterSeconds: rateCheck.retryAfterSec,
      error:
        rateCheck.reason === 'cooldown'
          ? `Please wait ${rateCheck.retryAfterSec}s before requesting another OTP.`
          : `Too many OTP requests. Please wait ${rateCheck.retryAfterSec}s before trying again.`,
    });
  }

  const otp = generateSixDigitOtp();
  const now = Date.now();
  const expiresAt = now + OTP_TTL_MS;
  const nonce = crypto.randomBytes(16).toString('hex');
  const deviceFingerprint = `DEV-${deviceId.slice(0, 4).toUpperCase()}-${deviceId.slice(-4).toUpperCase()}`;

  // Deliver OTP directly via configured backend provider (NEVER return OTP in JSON or logs)
  const delivery =
    channel === 'email'
      ? await sendEmailOtp(target, otp, deviceLabel, deviceFingerprint, recipientName)
      : await sendSmsOtp(target, otp, deviceFingerprint);

  if (!delivery.sent) {
    return res.status(delivery.statusCode || 503).json({
      ok: false,
      error: delivery.error || 'OTP delivery service unavailable.',
    });
  }

  // Register new nonce — invalidates any previous OTP for this target & device
  registerNewOtpChallenge(challengeKey, nonce, expiresAt, now);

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
    resendCooldownSeconds: Math.floor(RESEND_COOLDOWN_MS / 1000),
    deviceFingerprint,
    deliveryMode: channel === 'email' ? 'email-sent' : 'sms-sent',
    deliveryNote:
      channel === 'email'
        ? `Verification code sent to ${target}. Valid for 5 minutes on ${deviceLabel}.`
        : `Verification code sent via SMS to +91 ${target.replace(/\D/g, '')}. Valid for 5 minutes on ${deviceLabel}.`,
  });
}
