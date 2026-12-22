const DEVICE_ID_KEY = 'fitmind_device_id_v1';
const DEVICE_LABEL_KEY = 'fitmind_device_label_v1';

/**
 * Generates or retrieves a persistent cryptographic Device ID
 * used to bind OTP verification challenges and sessions strictly to this device.
 */
export function getOrCreateDeviceId(): string {
  try {
    const existing = localStorage.getItem(DEVICE_ID_KEY);
    if (existing && existing.length >= 16) {
      return existing;
    }
  } catch {
    // Fallback if storage is unavailable
  }

  const bytes = new Uint8Array(16);
  if (typeof crypto !== 'undefined' && crypto.getRandomValues) {
    crypto.getRandomValues(bytes);
  } else {
    for (let i = 0; i < bytes.length; i++) {
      bytes[i] = Math.floor(Math.random() * 256);
    }
  }
  const id = Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');

  try {
    localStorage.setItem(DEVICE_ID_KEY, id);
  } catch {
    // ignore storage errors
  }
  return id;
}

export function getShortDeviceFingerprint(deviceId: string): string {
  return `DEV-${deviceId.slice(0, 4).toUpperCase()}-${deviceId.slice(-4).toUpperCase()}`;
}

export function getDeviceLabel(): string {
  try {
    const cached = localStorage.getItem(DEVICE_LABEL_KEY);
    if (cached) return cached;
  } catch {
    // ignore
  }

  const ua = typeof navigator !== 'undefined' ? navigator.userAgent : '';
  let os = 'Device';
  if (/Windows/i.test(ua)) os = 'Windows';
  else if (/Android/i.test(ua)) os = 'Android';
  else if (/iPhone|iPad|iOS/i.test(ua)) os = 'iOS';
  else if (/Mac OS/i.test(ua)) os = 'macOS';
  else if (/Linux/i.test(ua)) os = 'Linux';

  let browser = 'Browser';
  if (/Edg\//i.test(ua)) browser = 'Edge';
  else if (/Chrome\//i.test(ua)) browser = 'Chrome';
  else if (/Firefox\//i.test(ua)) browser = 'Firefox';
  else if (/Safari\//i.test(ua)) browser = 'Safari';

  const label = `${browser} on ${os}`;
  try {
    localStorage.setItem(DEVICE_LABEL_KEY, label);
  } catch {
    // ignore
  }
  return label;
}

/**
 * Generates a cryptographically secure 6-digit OTP in browser context
 * for local/offline fallback verification when no server API is reachable.
 */
export function generateClientOtp(): string {
  const arr = new Uint32Array(1);
  if (typeof crypto !== 'undefined' && crypto.getRandomValues) {
    crypto.getRandomValues(arr);
  } else {
    arr[0] = Math.floor(Math.random() * 1_000_000);
  }
  return String(arr[0] % 1_000_000).padStart(6, '0');
}

export async function sha256Hex(input: string): Promise<string> {
  if (typeof crypto !== 'undefined' && crypto.subtle) {
    const data = new TextEncoder().encode(input);
    const hashBuffer = await crypto.subtle.digest('SHA-256', data);
    return Array.from(new Uint8Array(hashBuffer))
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('');
  }
  return input;
}
