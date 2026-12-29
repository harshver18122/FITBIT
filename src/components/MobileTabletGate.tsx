import React, { useEffect, useState } from 'react';

interface MobileTabletGateProps {
  children: React.ReactNode;
}

function isPhoneOrTablet(): boolean {
  if (typeof window === 'undefined') return true;
  const ua = navigator.userAgent || '';
  const isMobileOs = /Android|iPhone|iPad|iPod/i.test(ua);
  const isIpadDesktopMode =
    /Macintosh/i.test(ua) && typeof navigator.maxTouchPoints === 'number' && navigator.maxTouchPoints > 1;
  const isCoarsePointer = window.matchMedia?.('(pointer: coarse)').matches ?? false;
  const isTabletOrPhoneWidth = window.innerWidth <= 1024;
  return isMobileOs || isIpadDesktopMode || isCoarsePointer || isTabletOrPhoneWidth;
}

export const MobileTabletGate: React.FC<MobileTabletGateProps> = ({ children }) => {
  const [allowed, setAllowed] = useState<boolean>(isPhoneOrTablet);

  useEffect(() => {
    const check = () => setAllowed(isPhoneOrTablet());
    window.addEventListener('resize', check);
    window.addEventListener('orientationchange', check);
    return () => {
      window.removeEventListener('resize', check);
      window.removeEventListener('orientationchange', check);
    };
  }, []);

  if (allowed) {
    return <>{children}</>;
  }

  return (
    <div className="min-h-screen w-full bg-background text-on-background flex items-center justify-center p-gutter-xl">
      <div className="w-full max-w-[440px] rounded-xl bg-surface-container-low border border-outline-variant p-gutter-xl flex flex-col items-center text-center gap-gutter-lg">
        <div className="flex items-center gap-gutter-sm">
          <span className="inline-flex items-center justify-center w-9 h-9 rounded-md bg-primary text-on-primary font-headline text-title-md">
            F
          </span>
          <span className="font-headline text-headline-md text-on-surface tracking-tight">
            FITMIND AI
          </span>
        </div>

        <div className="flex items-center justify-center gap-gutter-md">
          <span className="inline-flex items-center justify-center w-14 h-14 rounded-lg bg-primary-container text-on-primary-container">
            <span className="material-symbols-outlined text-[28px]" aria-hidden="true">
              smartphone
            </span>
          </span>
          <span className="inline-flex items-center justify-center w-14 h-14 rounded-lg bg-secondary-container text-on-secondary-container">
            <span className="material-symbols-outlined text-[28px]" aria-hidden="true">
              tablet_android
            </span>
          </span>
        </div>

        <div className="flex flex-col gap-gutter-xs">
          <h1 className="font-headline text-headline-lg text-on-surface">
            Phone &amp; Tablet Only
          </h1>
          <p className="text-body-md text-on-surface-variant">
            FITMIND AI is designed exclusively for <strong>Android</strong> and{' '}
            <strong>iOS</strong> smartphones and tablets. Open this app on your phone
            or tablet (or resize your window to mobile/tablet width).
          </p>
        </div>

        <div className="w-full grid grid-cols-2 gap-gutter-sm">
          <div className="p-gutter-md rounded-md bg-surface-container border border-outline-variant flex items-center justify-center gap-gutter-xs">
            <span className="material-symbols-outlined text-primary text-title-md" aria-hidden="true">
              phone_android
            </span>
            <span className="text-label-sm text-on-surface">Android</span>
          </div>
          <div className="p-gutter-md rounded-md bg-surface-container border border-outline-variant flex items-center justify-center gap-gutter-xs">
            <span className="material-symbols-outlined text-primary text-title-md" aria-hidden="true">
              phone_iphone
            </span>
            <span className="text-label-sm text-on-surface">iOS / iPadOS</span>
          </div>
        </div>

        <a
          href="https://github.com/harshver18122/FITBIT/releases/latest/download/FITMIND-AI.apk"
          target="_blank"
          rel="noopener noreferrer"
          className="w-full inline-flex items-center justify-center gap-gutter-sm min-h-[48px] px-gutter-xl rounded-full fit-btn-primary font-body text-label-lg transition-transform duration-state-change active:scale-95"
        >
          <span className="material-symbols-outlined text-title-md" aria-hidden="true">
            download
          </span>
          <span>Download Android APK</span>
        </a>

        <span className="text-label-sm text-on-surface-variant font-mono">
          fitbit-black.vercel.app
        </span>
      </div>
    </div>
  );
};
