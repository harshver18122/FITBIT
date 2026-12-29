import { Capacitor } from '@capacitor/core';

export interface AndroidPermissionReport {
  platform: 'android' | 'ios' | 'web';
  requested: boolean;
  activityRecognition: PermissionState | 'granted' | 'denied' | 'unsupported';
  location: PermissionState | 'granted' | 'denied' | 'unsupported';
  bodySensors: 'granted' | 'denied' | 'unsupported';
}

interface NativeAndroidPermissionBridge {
  requestActivityPermissions?: () => Promise<{
    activityRecognition?: boolean;
    location?: boolean;
    bodySensors?: boolean;
  }>;
}

declare global {
  interface Window {
    AndroidPermissionBridge?: NativeAndroidPermissionBridge;
  }
}

/**
 * Safely requests runtime activity, location, and sensor permissions on startup
 * without blocking or breaking web browsers.
 */
export async function requestStartupFitnessPermissions(): Promise<AndroidPermissionReport> {
  const platform = Capacitor.getPlatform() as 'android' | 'ios' | 'web';

  const report: AndroidPermissionReport = {
    platform,
    requested: false,
    activityRecognition: 'unsupported',
    location: 'unsupported',
    bodySensors: 'unsupported',
  };

  if (typeof window === 'undefined') return report;

  // 1. Native Android bridge (if exposed by MainActivity / Capacitor plugin)
  if (platform === 'android' && window.AndroidPermissionBridge?.requestActivityPermissions) {
    try {
      const res = await window.AndroidPermissionBridge.requestActivityPermissions();
      report.requested = true;
      report.activityRecognition = res.activityRecognition ? 'granted' : 'denied';
      report.location = res.location ? 'granted' : 'denied';
      report.bodySensors = res.bodySensors ? 'granted' : 'denied';
      return report;
    } catch {
      report.requested = true;
    }
  }

  // 2. Geolocation runtime prompt (only on native Android/iOS or when previously granted)
  if (platform === 'android' && 'geolocation' in navigator) {
    report.requested = true;
    await new Promise<void>((resolve) => {
      navigator.geolocation.getCurrentPosition(
        () => {
          report.location = 'granted';
          resolve();
        },
        (err) => {
          report.location = err.code === err.PERMISSION_DENIED ? 'denied' : 'prompt';
          resolve();
        },
        { timeout: 6000, maximumAge: 60_000 }
      );
    });
  }

  // 3. Query Permissions API state safely if available
  if ('permissions' in navigator && navigator.permissions?.query) {
    try {
      const geoStatus = await navigator.permissions.query({
        name: 'geolocation' as PermissionName,
      });
      if (report.location === 'unsupported') {
        report.location = geoStatus.state;
      }
    } catch {
      // Permissions API query not supported on all WebViews
    }
  }

  return report;
}
