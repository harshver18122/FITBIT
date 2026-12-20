import React, { useEffect, useRef, useState } from 'react';

export interface AuthUser {
  name: string;
  phone: string;
  email: string;
  optInReminders: boolean;
}

interface LoginRegisterViewProps {
  onAuthenticated: (user: AuthUser) => void;
}

export const LoginRegisterView: React.FC<LoginRegisterViewProps> = ({
  onAuthenticated,
}) => {
  const [authMode, setAuthMode] = useState<'login' | 'register'>('login');
  const [loginMethod, setLoginMethod] = useState<'phone' | 'email'>('phone');
  const [step, setStep] = useState<'auth' | 'otp'>('auth');

  // Form fields
  const [loginPhone, setLoginPhone] = useState('');
  const [loginEmail, setLoginEmail] = useState('');
  const [regName, setRegName] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [regPhone, setRegPhone] = useState('');
  const [ageConsent, setAgeConsent] = useState(true);
  const [optInReminders, setOptInReminders] = useState(false);

  // Feedback banners & validation
  const [formFeedback, setFormFeedback] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);

  // Quick Settings Drawer
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [isDark, setIsDark] = useState(() =>
    document.documentElement.classList.contains('dark')
  );
  const [workoutReminders, setWorkoutReminders] = useState(true);
  const [weeklyAiReport, setWeeklyAiReport] = useState(false);

  // OTP Step state (from fitmind_ai_email_phone_otp)
  const [otpChannel, setOtpChannel] = useState<'phone' | 'email'>('phone');
  const [otpDigits, setOtpDigits] = useState<string[]>(['', '', '', '', '', '']);
  const [otpSecondsLeft, setOtpSecondsLeft] = useState(28);
  const [otpError, setOtpError] = useState(false);
  const [otpSuccess, setOtpSuccess] = useState(false);
  const otpRefs = useRef<(HTMLInputElement | null)[]>([]);

  useEffect(() => {
    if (step !== 'otp' || otpSecondsLeft <= 0) return;
    const id = window.setInterval(() => {
      setOtpSecondsLeft((s) => Math.max(0, s - 1));
    }, 1000);
    return () => window.clearInterval(id);
  }, [step, otpSecondsLeft]);

  const toggleDarkMode = () => {
    const nextDark = document.documentElement.classList.toggle('dark');
    setIsDark(nextDark);
  };

  const formatPhoneDisplay = (digits: string) => {
    const clean = digits.replace(/\D/g, '').slice(0, 10);
    if (clean.length <= 5) return clean;
    return `${clean.slice(0, 5)} ${clean.slice(5)}`;
  };

  const handleLoginSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (loginMethod === 'phone' && loginPhone.replace(/\D/g, '').length < 10) {
      setFormError('Enter a valid 10-digit +91 mobile number.');
      return;
    }
    if (loginMethod === 'email' && !loginEmail.includes('@')) {
      setFormError('Enter a valid email address.');
      return;
    }

    setFormFeedback(
      loginMethod === 'phone'
        ? `Check your messages (+91 ${formatPhoneDisplay(loginPhone)}) and enter the 6-digit OTP.`
        : `Check your inbox (${loginEmail}) and enter the 6-digit OTP.`
    );
    setOtpChannel(loginMethod);
    setOtpSecondsLeft(28);
    setOtpError(false);
    setOtpSuccess(false);
    setStep('otp');
  };

  const handleRegisterSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (!regName.trim()) {
      setFormError('Please enter your full name.');
      return;
    }
    if (!regEmail.includes('@')) {
      setFormError('Please enter a valid email address.');
      return;
    }
    if (regPhone.replace(/\D/g, '').length < 10) {
      setFormError('Please enter a valid 10-digit +91 mobile number.');
      return;
    }
    if (!ageConsent) {
      setFormError('Please confirm you are 18+ years old and agree to the Privacy Policy & Terms.');
      return;
    }

    setFormFeedback('Verify both your +91 mobile and email OTP on the next step.');
    setOtpChannel('phone');
    setOtpSecondsLeft(28);
    setOtpError(false);
    setOtpSuccess(false);
    setStep('otp');
  };

  const handleOtpInput = (idx: number, raw: string) => {
    const val = raw.replace(/\D/g, '').slice(0, 1);
    setOtpDigits((prev) => {
      const next = [...prev];
      next[idx] = val;
      return next;
    });
    setOtpError(false);
    if (val && idx < 5) {
      otpRefs.current[idx + 1]?.focus();
    }
  };

  const handleOtpKeyDown = (idx: number, e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Backspace' && !otpDigits[idx] && idx > 0) {
      otpRefs.current[idx - 1]?.focus();
    }
  };

  const handleVerifyOtp = (e: React.FormEvent) => {
    e.preventDefault();
    const code = otpDigits.join('');
    if (code.length < 6) {
      setOtpError(true);
      setOtpSuccess(false);
      return;
    }
    setOtpError(false);
    setOtpSuccess(true);

    const finalPhone =
      authMode === 'register'
        ? regPhone.replace(/\D/g, '')
        : loginMethod === 'phone'
        ? loginPhone.replace(/\D/g, '')
        : '';
    const finalEmail =
      authMode === 'register'
        ? regEmail.trim()
        : loginMethod === 'email'
        ? loginEmail.trim()
        : '';
    const finalName =
      authMode === 'register' && regName.trim()
        ? regName.trim()
        : finalEmail
        ? finalEmail.split('@')[0]
        : 'FITMIND Athlete';

    window.setTimeout(() => {
      onAuthenticated({
        name: finalName,
        phone: finalPhone,
        email: finalEmail,
        optInReminders: authMode === 'register' ? optInReminders : workoutReminders,
      });
    }, 450);
  };

  const activePhone =
    authMode === 'register' && regPhone ? regPhone : loginPhone;
  const activeEmail =
    authMode === 'register' && regEmail ? regEmail : loginEmail;

  return (
    <div className="min-h-screen w-full bg-light-background dark:bg-dark-background text-light-on-background dark:text-dark-on-background font-body antialiased flex justify-center">
      <div className="min-h-screen w-full max-w-[390px] mx-auto px-page-margin py-gutter-lg flex flex-col justify-between gap-gutter-xl relative">
        {/* Top Bar: Settings option in Top-Left Corner + Brand Wordmark */}
        <header className="flex items-center justify-between gap-gutter-md">
          <div className="flex items-center gap-gutter-sm">
            <button
              id="open-settings-btn"
              data-component-id="button-icon"
              data-component-type="button"
              data-component-variant="icon"
              type="button"
              aria-label="Open settings"
              aria-expanded={drawerOpen}
              aria-controls="settings-drawer"
              onClick={() => setDrawerOpen(true)}
              className="inline-flex items-center justify-center w-11 h-11 rounded-full bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface dark:text-dark-on-surface transition-colors duration-state-change ease-state-change hover:bg-light-surface-container-high hover:dark:bg-dark-surface-container-high focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-light-primary focus-visible:dark:outline-dark-primary"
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
          /* Main Auth Content (Login & Register) */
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
                Sign in or create your account with verified email and +91 mobile OTP.
              </p>
            </section>

            {/* Auth Mode Tabs: Sign In / Register */}
            <section
              data-component-id="tabs-horizontal"
              data-component-type="tabs"
              data-component-variant="horizontal"
              className="flex flex-col gap-gutter-lg"
            >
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
                  <span>Sign In</span>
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
                  <span>Register</span>
                </button>
              </div>

              {authMode === 'login' ? (
                /* PANEL 1: SIGN IN */
                <div role="tabpanel" id="panel-login" aria-labelledby="tab-login" className="flex flex-col gap-gutter-lg">
                  {/* Channel Switcher: Phone OTP vs Email OTP */}
                  <div
                    className="grid grid-cols-2 gap-gutter-sm p-gutter-xs rounded-md bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant"
                    role="group"
                    aria-label="Sign in method"
                  >
                    <button
                      id="login-method-phone"
                      type="button"
                      aria-pressed={loginMethod === 'phone'}
                      onClick={() => {
                        setLoginMethod('phone');
                        setFormError(null);
                      }}
                      className={`inline-flex items-center justify-center gap-gutter-xs min-h-[36px] rounded-sm text-label-sm transition-colors duration-state-change ${
                        loginMethod === 'phone'
                          ? 'bg-light-surface-container-highest dark:bg-dark-surface-container-highest text-light-primary dark:text-dark-primary'
                          : 'text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface hover:dark:text-dark-on-surface'
                      }`}
                    >
                      <span className="material-symbols-outlined text-label-lg" aria-hidden="true">
                        smartphone
                      </span>
                      <span>+91 Phone OTP</span>
                    </button>
                    <button
                      id="login-method-email"
                      type="button"
                      aria-pressed={loginMethod === 'email'}
                      onClick={() => {
                        setLoginMethod('email');
                        setFormError(null);
                      }}
                      className={`inline-flex items-center justify-center gap-gutter-xs min-h-[36px] rounded-sm text-label-sm transition-colors duration-state-change ${
                        loginMethod === 'email'
                          ? 'bg-light-surface-container-highest dark:bg-dark-surface-container-highest text-light-primary dark:text-dark-primary'
                          : 'text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface hover:dark:text-dark-on-surface'
                      }`}
                    >
                      <span className="material-symbols-outlined text-label-lg" aria-hidden="true">
                        mail
                      </span>
                      <span>Email &amp; OTP</span>
                    </button>
                  </div>

                  <form id="login-form" className="flex flex-col gap-gutter-lg" onSubmit={handleLoginSubmit} noValidate>
                    {loginMethod === 'phone' ? (
                      <div className="flex flex-col gap-gutter-xs">
                        <label htmlFor="login-phone" className="flex flex-col gap-gutter-xs w-full">
                          <span className="text-label-lg text-light-on-surface dark:text-dark-on-surface">
                            Mobile number
                          </span>
                          <div className="flex items-center rounded-md bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant focus-within:border-light-primary focus-within:dark:border-dark-primary focus-within:ring-1 focus-within:ring-light-primary focus-within:dark:ring-dark-primary transition-colors duration-state-change">
                            <span className="px-gutter-md py-gutter-md font-mono text-mono-sm text-light-on-surface dark:text-dark-on-surface border-r border-light-outline-variant dark:border-dark-outline-variant tabular-nums">
                              +91
                            </span>
                            <input
                              id="login-phone"
                              type="tel"
                              inputMode="numeric"
                              maxLength={10}
                              placeholder="Enter 10-digit number"
                              value={loginPhone}
                              onChange={(e) => setLoginPhone(e.target.value.replace(/\D/g, ''))}
                              className="w-full min-h-[48px] px-gutter-md py-gutter-md bg-transparent border-0 font-mono text-body-lg text-light-on-surface dark:text-dark-on-surface placeholder:text-light-on-surface-variant placeholder:dark:text-dark-on-surface-variant focus:ring-0 focus:outline-none tabular-nums"
                            />
                          </div>
                          <span className="text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                            We send a 6-digit SMS OTP to verify your login.
                          </span>
                        </label>
                      </div>
                    ) : (
                      <div className="flex flex-col gap-gutter-xs">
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
                              placeholder="you@example.com"
                              value={loginEmail}
                              onChange={(e) => setLoginEmail(e.target.value)}
                              className="w-full min-h-[48px] pl-11 pr-gutter-lg py-gutter-md rounded-md bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant text-body-lg text-light-on-surface dark:text-dark-on-surface placeholder:text-light-on-surface-variant placeholder:dark:text-dark-on-surface-variant focus:border-light-primary focus:dark:border-dark-primary focus:ring-1 focus:ring-light-primary focus:dark:ring-dark-primary focus:outline-none transition-colors duration-state-change"
                            />
                          </div>
                          <span className="text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                            Receive a one-time verification code on your inbox.
                          </span>
                        </label>
                      </div>
                    )}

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
                      data-component-id="button-primary"
                      data-component-type="button"
                      data-component-variant="primary"
                      type="submit"
                      className="w-full inline-flex items-center justify-center gap-gutter-sm min-h-[48px] px-gutter-xl py-gutter-md rounded-full bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-body text-label-lg transition-colors duration-state-change ease-state-change hover:bg-light-on-primary-container hover:dark:bg-dark-on-primary-container active:scale-[0.98]"
                    >
                      <span>Send Verification OTP</span>
                      <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                        arrow_forward
                      </span>
                    </button>
                  </form>

                  {/* Plan Summary Strip */}
                  <article className="p-gutter-lg rounded-lg bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant flex flex-col gap-gutter-sm">
                    <header className="flex items-center justify-between gap-gutter-md">
                      <span className="text-label-lg text-light-on-surface dark:text-dark-on-surface">
                        Free &amp; Premium Plans
                      </span>
                      <span className="font-mono text-mono-sm text-light-primary dark:text-dark-primary tabular-nums">
                        ₹0 · ₹199/mo
                      </span>
                    </header>
                    <p className="text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                      Free tier includes basic workout logs and verified Indian food search. Premium unlocks AI summaries and weekly progress reports.
                    </p>
                  </article>
                </div>
              ) : (
                /* PANEL 2: REGISTER (Email + Phone Verification) */
                <div role="tabpanel" id="panel-register" aria-labelledby="tab-register" className="flex flex-col gap-gutter-lg">
                  <form id="register-form" className="flex flex-col gap-gutter-md" onSubmit={handleRegisterSubmit} noValidate>
                    <label className="flex flex-col gap-gutter-xs w-full">
                      <span className="text-label-lg text-light-on-surface dark:text-dark-on-surface">
                        Full name
                      </span>
                      <input
                        id="reg-name"
                        type="text"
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
                          placeholder="you@example.com"
                          value={regEmail}
                          onChange={(e) => setRegEmail(e.target.value)}
                          className="w-full min-h-[48px] pl-11 pr-gutter-lg py-gutter-md rounded-md bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant text-body-lg text-light-on-surface dark:text-dark-on-surface placeholder:text-light-on-surface-variant placeholder:dark:text-dark-on-surface-variant focus:border-light-primary focus:dark:border-dark-primary focus:ring-1 focus:ring-light-primary focus:dark:ring-dark-primary focus:outline-none transition-colors duration-state-change"
                        />
                      </div>
                    </label>

                    <label className="flex flex-col gap-gutter-xs w-full">
                      <div className="flex items-center justify-between">
                        <span className="text-label-lg text-light-on-surface dark:text-dark-on-surface">
                          Mobile number
                        </span>
                        <span className="text-label-sm text-light-primary dark:text-dark-primary">
                          OTP required
                        </span>
                      </div>
                      <div className="flex items-center rounded-md bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant focus-within:border-light-primary focus-within:dark:border-dark-primary focus-within:ring-1 focus-within:ring-light-primary focus-within:dark:ring-dark-primary transition-colors duration-state-change">
                        <span className="px-gutter-md py-gutter-md font-mono text-mono-sm text-light-on-surface dark:text-dark-on-surface border-r border-light-outline-variant dark:border-dark-outline-variant tabular-nums">
                          +91
                        </span>
                        <input
                          id="reg-phone"
                          type="tel"
                          inputMode="numeric"
                          maxLength={10}
                          placeholder="Enter 10-digit number"
                          value={regPhone}
                          onChange={(e) => setRegPhone(e.target.value.replace(/\D/g, ''))}
                          className="w-full min-h-[48px] px-gutter-md py-gutter-md bg-transparent border-0 font-mono text-body-lg text-light-on-surface dark:text-dark-on-surface placeholder:text-light-on-surface-variant placeholder:dark:text-dark-on-surface-variant focus:ring-0 focus:outline-none tabular-nums"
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
                      data-component-id="button-primary"
                      data-component-type="button"
                      data-component-variant="primary"
                      type="submit"
                      className="w-full mt-gutter-xs inline-flex items-center justify-center gap-gutter-sm min-h-[48px] px-gutter-xl py-gutter-md rounded-full bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-body text-label-lg transition-colors duration-state-change ease-state-change hover:bg-light-on-primary-container hover:dark:bg-dark-on-primary-container active:scale-[0.98]"
                    >
                      <span>Create Account &amp; Verify</span>
                      <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                        arrow_forward
                      </span>
                    </button>
                  </form>
                </div>
              )}
            </section>
          </main>
        ) : (
          /* Main OTP Verification Flow (from fitmind_ai_email_phone_otp) */
          <main className="flex flex-col gap-gutter-xl flex-1">
            <section className="flex flex-col gap-gutter-xs">
              <h1 className="font-headline text-display-lg-mobile text-light-on-surface dark:text-dark-on-surface text-balance">
                Verify your identity
              </h1>
              <p className="text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant text-pretty">
                Enter the 6-digit code sent to your +91 mobile number and email address to secure your account.
              </p>
            </section>

            {formFeedback && (
              <div
                role="status"
                className="p-gutter-md rounded-md bg-light-primary-container dark:bg-dark-primary-container border border-light-primary dark:border-dark-primary flex items-start gap-gutter-sm"
              >
                <span className="material-symbols-outlined text-light-on-primary-container dark:text-dark-on-primary-container text-title-md shrink-0" aria-hidden="true">
                  check_circle
                </span>
                <div className="flex flex-col gap-gutter-xs">
                  <span className="text-label-lg text-light-on-primary-container dark:text-dark-on-primary-container">
                    6-digit OTP sent
                  </span>
                  <span className="text-label-sm text-light-on-primary-container dark:text-dark-on-primary-container">
                    {formFeedback}
                  </span>
                </div>
              </div>
            )}

            {/* Dual Verification Status Cards */}
            <section className="grid grid-cols-1 gap-gutter-sm" aria-label="Verification targets">
              <div
                className={`p-gutter-md rounded-md bg-light-surface-container-low dark:bg-dark-surface-container-low border flex items-center justify-between gap-gutter-md ${
                  otpChannel === 'phone'
                    ? 'border-light-primary dark:border-dark-primary'
                    : 'border-light-outline-variant dark:border-dark-outline-variant'
                }`}
              >
                <div className="flex items-center gap-gutter-md">
                  <span
                    className={`material-symbols-outlined text-title-md ${
                      otpChannel === 'phone'
                        ? 'text-light-primary dark:text-dark-primary'
                        : 'text-light-on-surface-variant dark:text-dark-on-surface-variant'
                    }`}
                    aria-hidden="true"
                  >
                    smartphone
                  </span>
                  <div className="flex flex-col">
                    <span className="text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                      Mobile SMS OTP
                    </span>
                    <span className="font-mono text-mono-sm text-light-on-surface dark:text-dark-on-surface tabular-nums">
                      +91 {formatPhoneDisplay(activePhone)}
                    </span>
                  </div>
                </div>
                <span
                  className={`px-gutter-sm py-gutter-xs rounded-full text-label-sm ${
                    otpChannel === 'phone'
                      ? 'bg-light-primary-container dark:bg-dark-primary-container text-light-on-primary-container dark:text-dark-on-primary-container'
                      : 'bg-light-surface-container-highest dark:bg-dark-surface-container-highest text-light-on-surface-variant dark:text-dark-on-surface-variant'
                  }`}
                >
                  {otpChannel === 'phone' ? 'Active' : 'Pending'}
                </span>
              </div>

              <div
                className={`p-gutter-md rounded-md bg-light-surface-container-low dark:bg-dark-surface-container-low border flex items-center justify-between gap-gutter-md ${
                  otpChannel === 'email'
                    ? 'border-light-primary dark:border-dark-primary'
                    : 'border-light-outline-variant dark:border-dark-outline-variant'
                }`}
              >
                <div className="flex items-center gap-gutter-md">
                  <span
                    className={`material-symbols-outlined text-title-md ${
                      otpChannel === 'email'
                        ? 'text-light-primary dark:text-dark-primary'
                        : 'text-light-on-surface-variant dark:text-dark-on-surface-variant'
                    }`}
                    aria-hidden="true"
                  >
                    mail
                  </span>
                  <div className="flex flex-col">
                    <span className="text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                      Email OTP
                    </span>
                    <span className="text-label-sm text-light-on-surface dark:text-dark-on-surface">
                      {activeEmail}
                    </span>
                  </div>
                </div>
                <span
                  className={`px-gutter-sm py-gutter-xs rounded-full text-label-sm ${
                    otpChannel === 'email'
                      ? 'bg-light-primary-container dark:bg-dark-primary-container text-light-on-primary-container dark:text-dark-on-primary-container'
                      : 'bg-light-surface-container-highest dark:bg-dark-surface-container-highest text-light-on-surface-variant dark:text-dark-on-surface-variant'
                  }`}
                >
                  {otpChannel === 'email' ? 'Active' : 'Pending'}
                </span>
              </div>
            </section>

            {/* Channel Switcher Tabs */}
            <div
              role="tablist"
              aria-label="Verification channel"
              className="grid grid-cols-2 p-gutter-xs rounded-full bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant"
            >
              <button
                role="tab"
                type="button"
                aria-selected={otpChannel === 'phone'}
                onClick={() => setOtpChannel('phone')}
                className={`inline-flex items-center justify-center gap-gutter-xs min-h-[40px] rounded-full font-body text-label-lg transition-colors duration-state-change ${
                  otpChannel === 'phone'
                    ? 'bg-light-surface-container-highest dark:bg-dark-surface-container-highest text-light-primary dark:text-dark-primary'
                    : 'text-light-on-surface-variant dark:text-dark-on-surface-variant'
                }`}
              >
                <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                  sms
                </span>
                <span>Phone OTP</span>
              </button>
              <button
                role="tab"
                type="button"
                aria-selected={otpChannel === 'email'}
                onClick={() => setOtpChannel('email')}
                className={`inline-flex items-center justify-center gap-gutter-xs min-h-[40px] rounded-full font-body text-label-lg transition-colors duration-state-change ${
                  otpChannel === 'email'
                    ? 'bg-light-surface-container-highest dark:bg-dark-surface-container-highest text-light-primary dark:text-dark-primary'
                    : 'text-light-on-surface-variant dark:text-dark-on-surface-variant'
                }`}
              >
                <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                  mark_email_read
                </span>
                <span>Email OTP</span>
              </button>
            </div>

            {/* 6-Digit OTP Input Form */}
            <form id="otp-form" className="flex flex-col gap-gutter-lg" onSubmit={handleVerifyOtp} noValidate>
              <div className="flex flex-col gap-gutter-sm">
                <div className="flex items-center justify-between">
                  <span className="text-label-lg text-light-on-surface dark:text-dark-on-surface">
                    Enter 6-digit code
                  </span>
                  <span className="font-mono text-mono-sm text-light-primary dark:text-dark-primary tabular-nums">
                    00:{String(otpSecondsLeft).padStart(2, '0')}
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
                    onClick={() => {
                      setOtpSecondsLeft(28);
                      setOtpDigits(['', '', '', '', '', '']);
                      setOtpError(false);
                    }}
                    className="text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-primary hover:dark:text-dark-primary transition-colors duration-state-change"
                  >
                    Resend code
                  </button>
                  <button
                    type="button"
                    onClick={() => setStep('auth')}
                    className="text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface hover:dark:text-dark-on-surface transition-colors duration-state-change"
                  >
                    Change number or email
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
                    Please enter all 6 digits to verify.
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
                    OTP verified! Proceeding to your FITMIND AI profile.
                  </span>
                </div>
              )}

              <button
                type="submit"
                className="w-full inline-flex items-center justify-center gap-gutter-sm min-h-[48px] px-gutter-xl py-gutter-md rounded-full bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-body text-label-lg transition-colors duration-state-change ease-state-change hover:bg-light-on-primary-container hover:dark:bg-dark-on-primary-container active:scale-[0.98]"
              >
                <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                  verified_user
                </span>
                <span>Verify &amp; Continue</span>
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
                Codes expire in 10 minutes. Never share your OTP.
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
                    className="inline-flex items-center justify-center w-10 h-10 rounded-full bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-container-high hover:dark:bg-dark-surface-container-high"
                  >
                    <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                      close
                    </span>
                  </button>
                </div>

                <div className="flex flex-col gap-gutter-md">
                  {/* Theme Mode Toggle */}
                  <div className="flex items-center justify-between gap-gutter-md p-gutter-md rounded-md bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant">
                    <div className="flex flex-col">
                      <span className="text-label-lg text-light-on-surface dark:text-dark-on-surface">
                        Dark Mode
                      </span>
                      <span className="text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                        {isDark ? 'Bluish-black theme' : 'Light ice-slate theme'}
                      </span>
                    </div>
                    <button
                      id="drawer-theme-switch"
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

                  {/* Workout Reminders */}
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

                  {/* Weekly AI Report */}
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

                  {/* Language Selector */}
                  <div className="flex items-center justify-between gap-gutter-md p-gutter-md rounded-md bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant">
                    <span className="text-label-lg text-light-on-surface dark:text-dark-on-surface">
                      Language
                    </span>
                    <span className="px-gutter-md py-gutter-xs rounded-full bg-light-surface-container-highest dark:bg-dark-surface-container-highest text-light-primary dark:text-dark-primary text-label-sm">
                      English (IN)
                    </span>
                  </div>
                </div>
              </div>

              <div className="flex flex-col gap-gutter-sm pt-gutter-lg border-t border-light-outline-variant dark:border-dark-outline-variant">
                <span className="text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  Privacy Policy · Terms · Support
                </span>
                <span className="text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  Data encrypted via Supabase Auth
                </span>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
