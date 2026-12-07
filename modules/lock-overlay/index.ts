import { requireOptionalNativeModule } from 'expo';

type LockOverlayNative = {
  canDrawOverlays(): boolean;
  requestOverlayPermission(): void;
  canScheduleExactAlarms(): boolean;
  requestExactAlarmPermission(): void;
  configure(
    enabled: boolean,
    intervalMin: number,
    startHour: number,
    endHour: number,
    startedAt: number,
    lastSatisfiedAt: number,
  ): void;
};

/** null in Expo Go (and on iOS): the phone-wide lock needs a development build on Android. */
export const LockOverlay = requireOptionalNativeModule<LockOverlayNative>('LockOverlay');
