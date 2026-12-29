import React, { useEffect, useRef, useState } from 'react';
import {
  getDeviceLabel,
  getOrCreateDeviceId,
  getShortDeviceFingerprint,
} from '../lib/deviceSecurity';

export interface AuthUser {
  name: string;
  phone: string;
  email: string;
  optInReminders: boolean;
  emailVerified?: boolean;
  authProvider?: 'email-otp' | 'google';
  deviceId: string;
  deviceFingerprint: string;
  deviceLabel: string;
  verifiedAt: string;
}

interface LoginRegisterViewProps {
  onAuthenticated: (user: AuthUser) => void;
}

const MAX_VERIFY_ATTEMPTS = 5;
const RESEND_COOLDOWN_SEC = 60;
const GOOGLE_CLIENT_ID = import.meta.env.VITE_GOOGLE_CLIENT_ID as string | undefined;

declare global {
  interface Window {
    google?: {
      accounts?: {
        id?: {
          initialize: (config: {
            client_id: string;
            callback: (response: { credential?: string }) => void;
          }) => void;
          renderButton: (
            parent: HTMLElement,
            options: Record<string, unknown>
          ) => void;
          prompt: () => void;
        };
      };
    };
  }
}

function decodeJwtPayload(token: string): Record<string, unknown> | null {
  try {
    const part = token.split('.')[1];
    if (!part) return null;
    const base64 = part.replace(/-/g, '+').replace(/_/g, '/');
    const json = decodeURIComponent(
      atob(base64)
        .split('')
        .map((c) => `%${`00${c.charCodeAt(0).toString(16)}`.slice(-2)}`)
        .join('')
    );
    return JSON.parse(json) as Record<string, unknown>;
  } catch {
    return null;
  }
}

export const LoginRegisterView: React.FC<LoginRegisterViewProps> = ({
  onAuthenticated,
}) => {
  const [authMode, setAuthMode] = useState<'login' | 'register'>('login');
  const [step, setStep] = useState<'auth' | 'otp'>('auth');

  // Device security identity bound to this browser/device
  const [deviceId] = useState(() => getOrCreateDeviceId());
  const [deviceLabel] = useState(() => getDeviceLabel());
  const deviceFingerprint = getShortDeviceFingerprint(deviceId);

  // Form fields (Email only — phone removed)
  const [loginEmail, setLoginEmail] = useState('');
  const [regName, setRegName] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [ageConsent, setAgeConsent] = useState(true);
  const [optInReminders, setOptInReminders] = useState(false);

  // Async & feedback state
  const [isSending, setIsSending] = useState(false);
  const [isVerifying, setIsVerifying] = useState(false);
  const [formFeedback, setFormFeedback] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);

  // Server-signed device-bound challenge (OTP is never stored or exposed on the client)
  const [challengeToken, setChallengeToken] = useState<string | null>(null);
  const [attemptsLeft, setAttemptsLeft] = useState(MAX_VERIFY_ATTEMPTS);

  // Google Sign-In container ref
  const googleBtnRef = useRef<HTMLDivElement | null>(null);
  const [googleReady, setGoogleReady] = useState(false);

  // Quick Settings Drawer
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [isDark, setIsDark] = useState(() =>
    document.documentElement.classList.contains('dark')
  );
  const [workoutReminders, setWorkoutReminders] = useState(true);
  const [weeklyAiReport, setWeeklyAiReport] = useState(false);

  // OTP Step state
  const [otpDigits, setOtpDigits] = useState<string[]>(['', '', '', '', '', '']);
  const [otpSecondsLeft, setOtpSecondsLeft] = useState(300);
  const [resendCooldownSec, setResendCooldownSec] = useState(0);
  const [otpError, setOtpError] = useState<string | null>(null);
  const [otpSuccess, setOtpSuccess] = useState(false);
  const otpRefs = useRef<(HTMLInputElement | null)[]>([]);

  useEffect(() => {
    if (step !== 'otp' || otpSecondsLeft <= 0) return;
    const id = window.setInterval(() => {
      setOtpSecondsLeft((s) => Math.max(0, s - 1));
    }, 1000);
    return () => window.clearInterval(id);
  }, [step, otpSecondsLeft]);

  useEffect(() => {
    if (resendCooldownSec <= 0) return;
    const id = window.setInterval(() => {
      setResendCooldownSec((s) => Math.max(0, s - 1));
    }, 1000);
    return () => window.clearInterval(id);
  }, [resendCooldownSec]);

  // Initialize Google Identity Services only when VITE_GOOGLE_CLIENT_ID is configured
  useEffect(() => {
    if (!GOOGLE_CLIENT_ID || step !== 'auth') return;

    const initGoogle = () => {
      if (!window.google?.accounts?.id || !googleBtnRef.current) return;
      window.google.accounts.id.initialize({
        client_id: GOOGLE_CLIENT_ID,
        callback: (response) => {
          if (!response.credential) {
            setFormError('Google sign-in failed. Please try again.');
            return;
          }
          const payload = decodeJwtPayload(response.credential);
          const email = String(payload?.email || '').trim().toLowerCase();
          const name = String(payload?.name || email.split('@')[0] || 'FITMIND Athlete');
          if (!email) {
            setFormError('Could not retrieve email from Google account.');
            return;
          }
          onAuthenticated({
            name,
            phone: '',
            email,
            optInReminders: authMode === 'register' ? optInReminders : workoutReminders,
            emailVerified: true,
            authProvider: 'google',
            deviceId,
            deviceFingerprint,
            deviceLabel,
            verifiedAt: new Date().toISOString(),
          });
        },
      });
      googleBtnRef.current.innerHTML = '';
      window.google.accounts.id.renderButton(googleBtnRef.current, {
        theme: isDark ? 'filled_black' : 'outline',
        size: 'large',
        shape: 'pill',
        text: authMode === 'register' ? 'signup_with' : 'continue_with',
        width: 340,
      });
      setGoogleReady(true);
    };

    if (window.google?.accounts?.id) {
      initGoogle();
      return;
    }

    const scriptId = 'google-identity-services';
    if (!document.getElementById(scriptId)) {
      const script = document.createElement('script');
      script.id = scriptId;
      script.src = 'https://accounts.google.com/gsi/client';
      script.async = true;
      script.defer = true;
      script.onload = initGoogle;
      document.head.appendChild(script);
    }
  }, [GOOGLE_CLIENT_ID, step, authMode, isDark, optInReminders, workoutReminders, deviceId, deviceFingerprint, deviceLabel, onAuthenticated]);

  const toggleDarkMode = () => {
    const nextDark = document.documentElement.classList.toggle('dark');
    setIsDark(nextDark);
  };

  const formatCountdown = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  };

  const activeEmail = (authMode === 'register' ? regEmail : loginEmail).trim().toLowerCase();

  const requestEmailOtp = async (rawEmail: string) => {
    const target = rawEmail.trim().toLowerCase();
    setIsSending(true);
    setFormError(null);
    setOtpError(null);
    setOtpSuccess(false);
    setOtpDigits(['', '', '', '', '', '']);
    setAttemptsLeft(MAX_VERIFY_ATTEMPTS);

    try {
      const response = await fetch('/api/send-otp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          target,
          channel: 'email',
          deviceId,
          deviceLabel,
          name: authMode === 'register' ? regName.trim() : undefined,
        }),
      });

      const contentType = response.headers.get('content-type') || '';
      if (!contentType.includes('application/json')) {
        setFormError(
          'Email OTP verification service is unavailable in this environment. Deploy on Vercel with RESEND_API_KEY configured.'
        );
        return false;
      }

      const data = await response.json();
      if (!response.ok) {
        if (typeof data.retryAfterSeconds === 'number' && data.retryAfterSeconds > 0) {
          setResendCooldownSec(data.retryAfterSeconds);
        }
        setFormError(data.error || 'Could not send verification email.');
        setOtpError(data.error || 'Could not send verification email.');
        return false;
      }

      setChallengeToken(data.challengeToken);
      setFormFeedback(
        data.deliveryNote ||
          `6-digit OTP sent to ${target}. Valid for 5 minutes on ${deviceLabel} (${deviceFingerprint}).`
      );
      setOtpSecondsLeft(data.ttlSeconds || 300);
      setResendCooldownSec(data.resendCooldownSeconds || RESEND_COOLDOWN_SEC);
      setStep('otp');
      return true;
    } catch {
      setFormError(
        'Unable to reach the OTP server. Please check your connection and try again.'
      );
      return false;
    } finally {
      setIsSending(false);
    }
  };

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(loginEmail.trim())) {
      setFormError('Enter a valid email address.');
      return;
    }
    await requestEmailOtp(loginEmail);
  };

  const handleRegisterSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    if (!regName.trim()) {
      setFormError('Please enter your full name.');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(regEmail.trim())) {
      setFormError('Please enter a valid email address.');
      return;
    }
    if (!ageConsent) {
      setFormError(
        'Please confirm you are 18+ years old and agree to the Privacy Policy & Terms.'
      );
      return;
    }
    await requestEmailOtp(regEmail);
  };

  const handleGoogleFallbackClick = () => {
    setFormError(
      'Google Sign-In is not configured yet. Add VITE_GOOGLE_CLIENT_ID in Vercel Environment Variables to enable Continue with Google.'
    );
  };

  const handleOtpInput = (idx: number, raw: string) => {
    const val = raw.replace(/\D/g, '').slice(0, 1);
    setOtpDigits((prev) => {
      const next = [...prev];
      next[idx] = val;
      return next;
    });
    setOtpError(null);
    if (val && idx < 5) {
      otpRefs.current[idx + 1]?.focus();
    }
  };

  const handleOtpKeyDown = (idx: number, e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Backspace' && !otpDigits[idx] && idx > 0) {
      otpRefs.current[idx - 1]?.focus();
    }
  };

  const handleOtpPaste = (e: React.ClipboardEvent<HTMLInputElement>) => {
    const pasted = e.clipboardData.getData('text').replace(/\D/g, '').slice(0, 6);
    if (pasted.length === 0) return;
    e.preventDefault();
    const next = ['', '', '', '', '', ''];
    for (let i = 0; i < pasted.length; i++) next[i] = pasted[i];
    setOtpDigits(next);
    setOtpError(null);
    otpRefs.current[Math.min(5, pasted.length - 1)]?.focus();
  };

  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    const code = otpDigits.join('');

    if (attemptsLeft <= 0) {
      setOtpError('Maximum attempts reached. Request a new email OTP.');
      return;
    }
    if (otpSecondsLeft <= 0) {
      setOtpError('This verification code has expired. Tap Resend OTP.');
      return;
    }
    if (code.length < 6) {
      setOtpError('Please enter all 6 digits to verify.');
      setOtpSuccess(false);
      return;
    }

    setIsVerifying(true);
    setOtpError(null);

    try {
      if (!challengeToken) {
        setOtpError('Verification session missing. Please request a new OTP.');
        return;
      }

      const response = await fetch('/api/verify-otp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          otp: code,
          target: activeEmail,
          channel: 'email',
          deviceId,
          challengeToken,
        }),
      });
      const data = await response.json();
      if (!response.ok) {
        if (typeof data.attemptsRemaining === 'number') {
          setAttemptsLeft(data.attemptsRemaining);
        } else {
          setAttemptsLeft((n) => Math.max(0, n - 1));
        }
        setOtpError(data.error || 'Verification failed.');
        setOtpSuccess(false);
        return;
      }
      setOtpSuccess(true);

      const finalName =
        authMode === 'register' && regName.trim()
          ? regName.trim()
          : activeEmail.split('@')[0] || 'FITMIND Athlete';

      window.setTimeout(() => {
        onAuthenticated({
          name: finalName,
          phone: '',
          email: activeEmail,
          optInReminders: authMode === 'register' ? optInReminders : workoutReminders,
          emailVerified: true,
          authProvider: 'email-otp',
          deviceId,
          deviceFingerprint,
          deviceLabel,
          verifiedAt: data.verifiedAt || new Date().toISOString(),
        });
      }, 450);
    } catch {
      setOtpError('Unable to verify right now. Please try again.');
    } finally {
      setIsVerifying(false);
    }
  };

  return (
    <div className="min-h-screen w-full bg-light-background dark:bg-dark-background text-light-on-background dark:text-dark-on-background font-body antialiased flex justify-center">
      <div className="min-h-screen w-full max-w-[430px] md:max-w-[540px] mx-auto px-page-margin safe-top safe-bottom flex flex-col justify-between gap-gutter-xl relative">
        {/* Top Bar: Settings option in Top-Left Corner + Brand Wordmark */}
        <header className="flex items-center justify-between gap-gutter-md">
          <div className="flex items-center gap-gutter-sm">
            <button
              id="open-settings-btn"
              type="button"
              aria-label="Open settings"
              aria-expanded={drawerOpen}
              aria-controls="settings-drawer"
              onClick={() => setDrawerOpen(true)}
              className="inline-flex items-center justify-center w-11 h-11 rounded-full bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface dark:text-dark-on-surface transition-colors duration-state-change hover:bg-light-surface-container-high hover:dark:bg-dark-surface-container-high"
            >
              <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                settings
              </span>
            </button>
            {step === 'otp' ? (
              <button
                type="button"
                aria-label="Go back"
                onClick={() => setStep('auth')}
                className="inline-flex items-center justify-center w-11 h-11 rounded-full bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface dark:text-dark-on-surface transition-colors duration-state-change hover:bg-light-surface-container-high hover:dark:bg-dark-surface-container-high"
              >
                <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                  arrow_back
                </span>
              </button>
            ) : (
              <span className="text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                Settings
              </span>
            )}
          </div>

          <div className="flex items-center gap-gutter-sm">
            <span className="inline-flex items-center justify-center w-7 h-7 rounded-sm bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-headline text-label-lg">
              F
            </span>
            <span className="font-headline text-title-md text-light-on-surface dark:text-dark-on-surface tracking-tight">
              FITMIND AI
            </span>
          </div>
        </header>

        {step === 'auth' ? (
          <main className="flex flex-col gap-gutter-xl flex-1">
            {/* Hero Copy */}
            <section className="flex flex-col gap-gutter-xs">
              <div className="inline-flex items-center gap-gutter-xs self-start px-gutter-md py-gutter-xs rounded-full bg-light-surface-container dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant">
                <span className="w-2 h-2 rounded-full bg-light-primary dark:bg-dark-primary" />
                <span className="text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  India · 18+ Fitness &amp; Nutrition
                </span>
              </div>
              <h1 className="font-headline text-display-lg-mobile text-light-on-surface dark:text-dark-on-surface text-balance">
                Train smarter. Track Indian meals.
              </h1>
              <p className="text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant text-pretty">
                Sign in or create your account using your verified Email ID or Google account.
              </p>
            </section>

            {/* Device-Binding Security Badge */}
            <section
              aria-label="Device security binding"
              className="p-gutter-md rounded-md bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant flex items-center justify-between gap-gutter-sm"
            >
              <div className="flex items-center gap-gutter-sm">
                <span
                  className="material-symbols-outlined text-light-primary dark:text-dark-primary text-title-md"
                  aria-hidden="true"
                >
                  verified_user
                </span>
                <div className="flex flex-col">
                  <span className="text-label-sm text-light-on-surface dark:text-dark-on-surface font-semibold">
                    Device-Bound Security
                  </span>
                  <span className="text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    {deviceLabel} · Verification locked to this device
                  </span>
                </div>
              </div>
              <span className="px-gutter-sm py-[2px] rounded-full bg-light-surface-container-highest dark:bg-dark-surface-container-highest font-mono text-[11px] text-light-primary dark:text-dark-primary shrink-0">
                {deviceFingerprint}
              </span>
            </section>

            {/* Auth Mode Tabs: Sign In / Register */}
            <section className="flex flex-col gap-gutter-lg">
              <div
                role="tablist"
                aria-label="Authentication mode"
                className="grid grid-cols-2 p-gutter-xs rounded-full bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant"
              >
                <button
                  role="tab"
                  id="tab-login"
                  aria-selected={authMode === 'login'}
                  type="button"
                  onClick={() => {
                    setAuthMode('login');
                    setFormError(null);
                  }}
                  className={`min-h-[40px] rounded-full font-body text-label-lg transition-colors duration-state-change ${
                    authMode === 'login'
                      ? 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary'
                      : 'text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface hover:dark:text-dark-on-surface'
                  }`}
                >
                  Sign In
                </button>
                <button
                  role="tab"
                  id="tab-register"
                  aria-selected={authMode === 'register'}
                  type="button"
                  onClick={() => {
                    setAuthMode('register');
                    setFormError(null);
                  }}
                  className={`min-h-[40px] rounded-full font-body text-label-lg transition-colors duration-state-change ${
                    authMode === 'register'
                      ? 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary'
                      : 'text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface hover:dark:text-dark-on-surface'
                  }`}
                >
                  Register
                </button>
              </div>

              {authMode === 'login' ? (
                <div role="tabpanel" id="panel-login" aria-labelledby="tab-login" className="flex flex-col gap-gutter-lg">
                  <form id="login-form" className="flex flex-col gap-gutter-lg" onSubmit={handleLoginSubmit} noValidate>
                    <label className="flex flex-col gap-gutter-xs w-full">
                      <span className="text-label-lg text-light-on-surface dark:text-dark-on-surface">
                        Email address
                      </span>
                      <div className="relative flex items-center">
                        <span
                          aria-hidden="true"
                          className="material-symbols-outlined absolute left-gutter-lg text-light-on-surface-variant dark:text-dark-on-surface-variant text-title-md pointer-events-none"
                        >
                          mail
                        </span>
                        <input
                          id="login-email"
                          type="email"
                          inputMode="email"
                          autoComplete="email"
                          placeholder="you@example.com"
                          value={loginEmail}
                          onChange={(e) => setLoginEmail(e.target.value)}
                          className="w-full min-h-[48px] pl-11 pr-gutter-lg py-gutter-md rounded-md bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant text-body-lg text-light-on-surface dark:text-dark-on-surface placeholder:text-light-on-surface-variant placeholder:dark:text-dark-on-surface-variant focus:border-light-primary focus:dark:border-dark-primary focus:ring-1 focus:ring-light-primary focus:dark:ring-dark-primary focus:outline-none transition-colors duration-state-change"
                        />
                      </div>
                      <span className="text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                        We&apos;ll send a 6-digit verification code to your email.
                      </span>
                    </label>

                    {formError && (
                      <div
                        role="alert"
                        className="p-gutter-md rounded-md bg-light-error-container dark:bg-dark-error-container border border-light-error dark:border-dark-error flex items-center gap-gutter-sm"
                      >
                        <span className="material-symbols-outlined text-light-on-error-container dark:text-dark-on-error-container text-title-md shrink-0" aria-hidden="true">
                          error
                        </span>
                        <span className="text-label-sm text-light-on-error-container dark:text-dark-on-error-container">
                          {formError}
                        </span>
                      </div>
                    )}

                    <button
                      id="login-submit-btn"
                      type="submit"
                      disabled={isSending}
                      className="w-full inline-flex items-center justify-center gap-gutter-sm min-h-[48px] px-gutter-xl py-gutter-md rounded-full bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-body text-label-lg transition-colors duration-state-change hover:opacity-95 active:scale-[0.98] disabled:opacity-60"
                    >
                      <span>{isSending ? 'Sending Email OTP...' : 'Send Email OTP'}</span>
                      <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                        arrow_forward
                      </span>
                    </button>
                  </form>

                  {/* Divider */}
                  <div className="flex items-center gap-gutter-md">
                    <span className="flex-1 h-px bg-light-outline-variant dark:bg-dark-outline-variant" />
                    <span className="text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                      OR
                    </span>
                    <span className="flex-1 h-px bg-light-outline-variant dark:bg-dark-outline-variant" />
                  </div>

                  {/* Google Login */}
                  <div className="flex flex-col items-center gap-gutter-sm">
                    {GOOGLE_CLIENT_ID ? (
                      <div ref={googleBtnRef} className="w-full flex justify-center min-h-[44px]" />
                    ) : null}
                    {(!GOOGLE_CLIENT_ID || !googleReady) && (
                      <button
                        type="button"
                        onClick={handleGoogleFallbackClick}
                        className="w-full inline-flex items-center justify-center gap-gutter-md min-h-[48px] px-gutter-xl rounded-full bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface dark:text-dark-on-surface font-body text-label-lg hover:bg-light-surface-container-high hover:dark:bg-dark-surface-container-high transition-colors duration-state-change"
                      >
                        <svg viewBox="0 0 24 24" className="w-5 h-5 shrink-0" aria-hidden="true">
                          <path
                            fill="#4285F4"
                            d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z"
                          />
                          <path
                            fill="#34A853"
                            d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09C3.26 21.3 7.31 24 12 24z"
                          />
                          <path
                            fill="#FBBC05"
                            d="M5.27 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.98-3.09z"
                          />
                          <path
                            fill="#EA4335"
                            d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z"
                          />
                        </svg>
                        <span>Continue with Google</span>
                      </button>
                    )}
                  </div>
                </div>
              ) : (
                <div role="tabpanel" id="panel-register" aria-labelledby="tab-register" className="flex flex-col gap-gutter-lg">
                  <form id="register-form" className="flex flex-col gap-gutter-md" onSubmit={handleRegisterSubmit} noValidate>
                    <label className="flex flex-col gap-gutter-xs w-full">
                      <span className="text-label-lg text-light-on-surface dark:text-dark-on-surface">
                        Full name
                      </span>
                      <input
                        id="reg-name"
                        type="text"
                        autoComplete="name"
                        placeholder="Your full name"
                        value={regName}
                        onChange={(e) => setRegName(e.target.value)}
                        className="w-full min-h-[48px] px-gutter-lg py-gutter-md rounded-md bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant text-body-lg text-light-on-surface dark:text-dark-on-surface placeholder:text-light-on-surface-variant placeholder:dark:text-dark-on-surface-variant focus:border-light-primary focus:dark:border-dark-primary focus:ring-1 focus:ring-light-primary focus:dark:ring-dark-primary focus:outline-none transition-colors duration-state-change"
                      />
                    </label>

                    <label className="flex flex-col gap-gutter-xs w-full">
                      <div className="flex items-center justify-between">
                        <span className="text-label-lg text-light-on-surface dark:text-dark-on-surface">
                          Email address
                        </span>
                        <span className="text-label-sm text-light-primary dark:text-dark-primary">
                          OTP required
                        </span>
                      </div>
                      <div className="relative flex items-center">
                        <span
                          aria-hidden="true"
                          className="material-symbols-outlined absolute left-gutter-lg text-light-on-surface-variant dark:text-dark-on-surface-variant text-title-md pointer-events-none"
                        >
                          mail
                        </span>
                        <input
                          id="reg-email"
                          type="email"
                          inputMode="email"
                          autoComplete="email"
                          placeholder="you@example.com"
                          value={regEmail}
                          onChange={(e) => setRegEmail(e.target.value)}
                          className="w-full min-h-[48px] pl-11 pr-gutter-lg py-gutter-md rounded-md bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant text-body-lg text-light-on-surface dark:text-dark-on-surface placeholder:text-light-on-surface-variant placeholder:dark:text-dark-on-surface-variant focus:border-light-primary focus:dark:border-dark-primary focus:ring-1 focus:ring-light-primary focus:dark:ring-dark-primary focus:outline-none transition-colors duration-state-change"
                        />
                      </div>
                    </label>

                    {/* Eligibility & Consent Checkboxes */}
                    <div className="flex flex-col gap-gutter-sm pt-gutter-xs">
                      <label className="flex items-start gap-gutter-md cursor-pointer">
                        <input
                          type="checkbox"
                          checked={ageConsent}
                          onChange={(e) => setAgeConsent(e.target.checked)}
                          className="mt-0.5 w-5 h-5 rounded-sm bg-light-surface-container-low dark:bg-dark-surface-container-low border-light-outline-variant dark:border-dark-outline-variant text-light-primary dark:text-dark-primary"
                        />
                        <span className="text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                          I confirm I am 18+ years old and agree to FITMIND AI&apos;s Privacy Policy &amp; Terms.
                        </span>
                      </label>
                      <label className="flex items-start gap-gutter-md cursor-pointer">
                        <input
                          type="checkbox"
                          checked={optInReminders}
                          onChange={(e) => setOptInReminders(e.target.checked)}
                          className="mt-0.5 w-5 h-5 rounded-sm bg-light-surface-container-low dark:bg-dark-surface-container-low border-light-outline-variant dark:border-dark-outline-variant text-light-primary dark:text-dark-primary"
                        />
                        <span className="text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                          Send me opt-in workout reminders and weekly AI progress summaries.
                        </span>
                      </label>
                    </div>

                    {formError && (
                      <div
                        role="alert"
                        className="p-gutter-md rounded-md bg-light-error-container dark:bg-dark-error-container border border-light-error dark:border-dark-error flex items-center gap-gutter-sm"
                      >
                        <span className="material-symbols-outlined text-light-on-error-container dark:text-dark-on-error-container text-title-md shrink-0" aria-hidden="true">
                          error
                        </span>
                        <span className="text-label-sm text-light-on-error-container dark:text-dark-on-error-container">
                          {formError}
                        </span>
                      </div>
                    )}

                    <button
                      id="register-submit-btn"
                      type="submit"
                      disabled={isSending}
                      className="w-full mt-gutter-xs inline-flex items-center justify-center gap-gutter-sm min-h-[48px] px-gutter-xl py-gutter-md rounded-full bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-body text-label-lg transition-colors duration-state-change hover:opacity-95 active:scale-[0.98] disabled:opacity-60"
                    >
                      <span>{isSending ? 'Sending Email OTP...' : 'Create Account & Verify Email'}</span>
                      <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                        arrow_forward
                      </span>
                    </button>
                  </form>

                  {/* Divider */}
                  <div className="flex items-center gap-gutter-md">
                    <span className="flex-1 h-px bg-light-outline-variant dark:bg-dark-outline-variant" />
                    <span className="text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                      OR
                    </span>
                    <span className="flex-1 h-px bg-light-outline-variant dark:bg-dark-outline-variant" />
                  </div>

                  {/* Google Sign-Up */}
                  <div className="flex flex-col items-center gap-gutter-sm">
                    {GOOGLE_CLIENT_ID ? (
                      <div ref={googleBtnRef} className="w-full flex justify-center min-h-[44px]" />
                    ) : null}
                    {(!GOOGLE_CLIENT_ID || !googleReady) && (
                      <button
                        type="button"
                        onClick={handleGoogleFallbackClick}
                        className="w-full inline-flex items-center justify-center gap-gutter-md min-h-[48px] px-gutter-xl rounded-full bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface dark:text-dark-on-surface font-body text-label-lg hover:bg-light-surface-container-high hover:dark:bg-dark-surface-container-high transition-colors duration-state-change"
                      >
                        <svg viewBox="0 0 24 24" className="w-5 h-5 shrink-0" aria-hidden="true">
                          <path
                            fill="#4285F4"
                            d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z"
                          />
                          <path
                            fill="#34A853"
                            d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09C3.26 21.3 7.31 24 12 24z"
                          />
                          <path
                            fill="#FBBC05"
                            d="M5.27 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.98-3.09z"
                          />
                          <path
                            fill="#EA4335"
                            d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z"
                          />
                        </svg>
                        <span>Sign up with Google</span>
                      </button>
                    )}
                  </div>
                </div>
              )}
            </section>
          </main>
        ) : (
          /* Email OTP Verification Step */
          <main className="flex flex-col gap-gutter-lg flex-1">
            <section className="flex flex-col gap-gutter-xs">
              <h1 className="font-headline text-display-lg-mobile text-light-on-surface dark:text-dark-on-surface text-balance">
                Verify your email
              </h1>
              <p className="text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant text-pretty">
                Enter the 6-digit verification code sent to <strong>{activeEmail}</strong>. This code is locked to this device ({deviceFingerprint}).
              </p>
            </section>

            {/* Security Status */}
            <section className="p-gutter-md rounded-md bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-primary dark:border-dark-primary flex flex-col gap-gutter-xs">
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-gutter-xs text-label-sm text-light-primary dark:text-dark-primary font-semibold">
                  <span className="material-symbols-outlined text-label-lg" aria-hidden="true">
                    shield
                  </span>
                  HMAC-SHA256 Device Lock Active
                </span>
                <span className="font-mono text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  {attemptsLeft}/{MAX_VERIFY_ATTEMPTS} tries
                </span>
              </div>
              <span className="text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                Bound Device: {deviceLabel} · ID {deviceFingerprint}
              </span>
            </section>

            {formFeedback && (
              <div
                role="status"
                className="p-gutter-md rounded-md bg-light-primary-container dark:bg-dark-primary-container border border-light-primary dark:border-dark-primary flex items-start gap-gutter-sm"
              >
                <span className="material-symbols-outlined text-light-on-primary-container dark:text-dark-on-primary-container text-title-md shrink-0" aria-hidden="true">
                  mark_email_read
                </span>
                <div className="flex flex-col gap-gutter-xs">
                  <span className="text-label-lg text-light-on-primary-container dark:text-dark-on-primary-container">
                    Verification email sent
                  </span>
                  <span className="text-label-sm text-light-on-primary-container dark:text-dark-on-primary-container">
                    {formFeedback}
                  </span>
                </div>
              </div>
            )}

            {/* 6-Digit OTP Input Form */}
            <form id="otp-form" className="flex flex-col gap-gutter-lg" onSubmit={handleVerifyOtp} noValidate>
              <div className="flex flex-col gap-gutter-sm">
                <div className="flex items-center justify-between">
                  <span className="text-label-lg text-light-on-surface dark:text-dark-on-surface">
                    Enter 6-digit code
                  </span>
                  <span className="font-mono text-mono-sm text-light-primary dark:text-dark-primary tabular-nums">
                    {formatCountdown(otpSecondsLeft)}
                  </span>
                </div>

                <div className="grid grid-cols-6 gap-gutter-sm" role="group" aria-label="6-digit OTP">
                  {otpDigits.map((digit, idx) => (
                    <input
                      key={idx}
                      ref={(el) => {
                        otpRefs.current[idx] = el;
                      }}
                      type="text"
                      inputMode="numeric"
                      maxLength={1}
                      value={digit}
                      placeholder="•"
                      aria-label={`Digit ${idx + 1}`}
                      onChange={(e) => handleOtpInput(idx, e.target.value)}
                      onKeyDown={(e) => handleOtpKeyDown(idx, e)}
                      onPaste={handleOtpPaste}
                      className={`w-full h-14 text-center rounded-md bg-light-surface-container-low dark:bg-dark-surface-container-low border font-mono text-mono-lg text-light-on-surface dark:text-dark-on-surface placeholder:text-light-on-surface-variant placeholder:dark:text-dark-on-surface-variant focus:border-light-primary focus:dark:border-dark-primary focus:ring-1 focus:ring-light-primary focus:dark:ring-dark-primary focus:outline-none tabular-nums ${
                        digit
                          ? 'border-light-primary dark:border-dark-primary'
                          : 'border-light-outline-variant dark:border-dark-outline-variant'
                      }`}
                    />
                  ))}
                </div>

                <div className="flex items-center justify-between pt-gutter-xs">
                  <button
                    type="button"
                    disabled={isSending || resendCooldownSec > 0}
                    onClick={() => requestEmailOtp(activeEmail)}
                    className="text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-primary hover:dark:text-dark-primary transition-colors duration-state-change disabled:opacity-50"
                  >
                    {isSending
                      ? 'Sending...'
                      : resendCooldownSec > 0
                      ? `Resend OTP in ${resendCooldownSec}s`
                      : 'Resend OTP'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setStep('auth')}
                    className="text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface hover:dark:text-dark-on-surface transition-colors duration-state-change"
                  >
                    Change email
                  </button>
                </div>
              </div>

              {otpError && (
                <div
                  role="alert"
                  className="p-gutter-md rounded-md bg-light-error-container dark:bg-dark-error-container border border-light-error dark:border-dark-error flex items-center gap-gutter-sm"
                >
                  <span className="material-symbols-outlined text-light-on-error-container dark:text-dark-on-error-container text-title-md shrink-0" aria-hidden="true">
                    error
                  </span>
                  <span className="text-label-sm text-light-on-error-container dark:text-dark-on-error-container">
                    {otpError}
                  </span>
                </div>
              )}

              {otpSuccess && (
                <div
                  role="status"
                  className="p-gutter-md rounded-md bg-light-success-container dark:bg-dark-success-container border border-light-success dark:border-dark-success flex items-center gap-gutter-sm"
                >
                  <span className="material-symbols-outlined text-light-on-success-container dark:text-dark-on-success-container text-title-md shrink-0" aria-hidden="true">
                    verified
                  </span>
                  <span className="text-label-sm text-light-on-success-container dark:text-dark-on-success-container">
                    Email verified ({deviceFingerprint})! Proceeding to your FITMIND AI profile.
                  </span>
                </div>
              )}

              <button
                type="submit"
                disabled={isVerifying}
                className="w-full inline-flex items-center justify-center gap-gutter-sm min-h-[48px] px-gutter-xl py-gutter-md rounded-full bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-body text-label-lg transition-colors duration-state-change hover:opacity-95 active:scale-[0.98] disabled:opacity-60"
              >
                <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                  verified_user
                </span>
                <span>{isVerifying ? 'Verifying Email...' : 'Verify & Continue'}</span>
              </button>
            </form>
          </main>
        )}

        {/* Footer Disclaimer */}
        <footer className="pt-gutter-md border-t border-light-outline-variant dark:border-dark-outline-variant flex items-center justify-between gap-gutter-md">
          {step === 'otp' ? (
            <div className="flex items-center gap-gutter-sm">
              <span className="material-symbols-outlined text-light-on-surface-variant dark:text-dark-on-surface-variant text-title-md" aria-hidden="true">
                lock
              </span>
              <span className="text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                Expires in 5 min · Locked to {deviceFingerprint}
              </span>
            </div>
          ) : (
            <>
              <span className="text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                Fitness tracking tool · Not medical advice
              </span>
              <span className="text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                v1.0
              </span>
            </>
          )}
        </footer>

        {/* Top-Left Settings Slide-Over Drawer */}
        {drawerOpen && (
          <div
            id="settings-drawer"
            className="fixed inset-0 z-50 flex justify-start bg-light-background/80 dark:bg-dark-background/80"
            onClick={(e) => {
              if (e.target === e.currentTarget) setDrawerOpen(false);
            }}
          >
            <div className="w-full max-w-[320px] min-h-screen bg-light-surface dark:bg-dark-surface border-r border-light-outline-variant dark:border-dark-outline-variant p-gutter-xl flex flex-col justify-between gap-gutter-xl">
              <div className="flex flex-col gap-gutter-xl">
                <div className="flex items-center justify-between">
                  <h2 className="font-headline text-headline-md text-light-on-surface dark:text-dark-on-surface">
                    Quick Settings
                  </h2>
                  <button
                    id="close-settings-btn"
                    type="button"
                    aria-label="Close settings"
                    onClick={() => setDrawerOpen(false)}
                    className="inline-flex items-center justify-center w-10 h-10 rounded-full bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface dark:text-dark-on-surface"
                  >
                    <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                      close
                    </span>
                  </button>
                </div>

                <div className="flex flex-col gap-gutter-md">
                  <div className="flex items-center justify-between gap-gutter-md p-gutter-md rounded-md bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant">
                    <div className="flex flex-col">
                      <span className="text-label-lg text-light-on-surface dark:text-dark-on-surface">
                        Dark Mode
                      </span>
                      <span className="text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                        {isDark ? 'Obsidian dark theme' : 'Crisp light theme'}
                      </span>
                    </div>
                    <button
                      type="button"
                      role="switch"
                      aria-checked={isDark}
                      aria-label="Dark Mode"
                      onClick={toggleDarkMode}
                      className={`relative shrink-0 inline-flex items-center w-12 h-7 rounded-full border p-0.5 transition-colors duration-state-change ${
                        isDark
                          ? 'bg-light-primary dark:bg-dark-primary border-light-primary dark:border-dark-primary'
                          : 'bg-light-surface-container-highest dark:bg-dark-surface-container-highest border-light-outline-variant dark:border-dark-outline-variant'
                      }`}
                    >
                      <span
                        className={`w-5 h-5 rounded-full transition-transform duration-state-change ${
                          isDark
                            ? 'bg-light-on-primary dark:bg-dark-on-primary translate-x-5'
                            : 'bg-light-on-surface-variant dark:bg-dark-on-surface-variant translate-x-0'
                        }`}
                      />
                    </button>
                  </div>

                  <div className="flex items-center justify-between gap-gutter-md p-gutter-md rounded-md bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant">
                    <div className="flex flex-col">
                      <span className="text-label-lg text-light-on-surface dark:text-dark-on-surface">
                        Workout Reminders
                      </span>
                      <span className="text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                        Respects quiet hours
                      </span>
                    </div>
                    <button
                      type="button"
                      role="switch"
                      aria-checked={workoutReminders}
                      onClick={() => setWorkoutReminders((v) => !v)}
                      className={`relative shrink-0 inline-flex items-center w-12 h-7 rounded-full border p-0.5 transition-colors duration-state-change ${
                        workoutReminders
                          ? 'bg-light-primary dark:bg-dark-primary border-light-primary dark:border-dark-primary'
                          : 'bg-light-surface-container-highest dark:bg-dark-surface-container-highest border-light-outline-variant dark:border-dark-outline-variant'
                      }`}
                    >
                      <span
                        className={`w-5 h-5 rounded-full transition-transform duration-state-change ${
                          workoutReminders
                            ? 'bg-light-on-primary dark:bg-dark-on-primary translate-x-5'
                            : 'bg-light-on-surface-variant dark:bg-dark-on-surface-variant translate-x-0'
                        }`}
                      />
                    </button>
                  </div>

                  <div className="flex items-center justify-between gap-gutter-md p-gutter-md rounded-md bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant">
                    <div className="flex flex-col">
                      <span className="text-label-lg text-light-on-surface dark:text-dark-on-surface">
                        Weekly AI Report
                      </span>
                      <span className="text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                        Sunday email summary
                      </span>
                    </div>
                    <button
                      type="button"
                      role="switch"
                      aria-checked={weeklyAiReport}
                      onClick={() => setWeeklyAiReport((v) => !v)}
                      className={`relative shrink-0 inline-flex items-center w-12 h-7 rounded-full border p-0.5 transition-colors duration-state-change ${
                        weeklyAiReport
                          ? 'bg-light-primary dark:bg-dark-primary border-light-primary dark:border-dark-primary'
                          : 'bg-light-surface-container-highest dark:bg-dark-surface-container-highest border-light-outline-variant dark:border-dark-outline-variant'
                      }`}
                    >
                      <span
                        className={`w-5 h-5 rounded-full transition-transform duration-state-change ${
                          weeklyAiReport
                            ? 'bg-light-on-primary dark:bg-dark-on-primary translate-x-5'
                            : 'bg-light-on-surface-variant dark:bg-dark-on-surface-variant translate-x-0'
                        }`}
                      />
                    </button>
                  </div>
                </div>
              </div>

              <div className="flex flex-col gap-gutter-sm pt-gutter-lg border-t border-light-outline-variant dark:border-dark-outline-variant">
                <span className="text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  Device ID: {deviceFingerprint} · {deviceLabel}
                </span>
                <span className="text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  HMAC-SHA256 Email &amp; Google Verification
                </span>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
