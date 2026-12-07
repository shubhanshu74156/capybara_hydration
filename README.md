# Capybara Hydration

A strict hydration reminder for Android (Expo / React Native). When a reminder comes due, the app locks to a proof screen. It only unlocks after you give one of these:

- **A live photo** of you with water. It has to come from the in-app camera; you can't upload from the gallery.
- **A hydration note.** Pick a source (Water, Tea, Juice…) and write at least 15 characters and 3 words.

## Setup

1. Install Node.js LTS: `winget install OpenJS.NodeJS.LTS`, then open a new terminal.
2. Install dependencies:
   ```
   cd hydration-lock
   npm install
   npx expo install --fix
   ```
3. Run it:
   - **Quick test:** run `npx expo start` and scan the QR code with the Expo Go app on your Android phone. Local notifications and the camera work in Expo Go.
   - **Full build (recommended):** with Android Studio installed, run `npx expo run:android`. You can also use `npx eas build -p android --profile development`.

## Testing the lock quickly

The shortest interval is 30 minutes. To test without waiting, set **Active hours** so a reminder slot falls a few minutes from now (slots start at the first-reminder hour and repeat every interval).

1. Save, then tap **Start strict reminders**.
2. When the slot passes, a notification appears that can't be swiped away, and the app locks.
3. While locked:
   - the Back button does nothing
   - reopening or relaunching the app returns to the lock screen
4. Submit a photo or a valid note to unlock.

## Logging a drink early

Tap **＋1 Log a drink** on the home screen when you drink without a reminder. It needs the same proof (live photo or note) and adds +1 to today's total. It doesn't change the reminder schedule: the next reminder still comes and still locks as usual. Early drinks are marked **🥤 Logged early** in History.

## Whole-phone lock (development build only)

The local native module `modules/lock-overlay` works like this:

1. At each reminder time, a native alarm fires, even if the app is closed or the phone has restarted.
2. When a reminder is due, a full-screen overlay covers every app and the home screen.
3. The overlay's only button is **Give proof**. It opens the in-app proof screen, and the overlay comes back if you leave without giving proof.
4. A foreground service keeps the lock alive, and Back is swallowed.

To set it up:

1. Build with `npx expo run:android`, which needs Android Studio. Or use EAS: `npx eas build -p android --profile development`.
2. On the home screen, grant **Display over other apps** and **Exact alarms**.

Expo Go can't load native modules, so there the app falls back to locking only itself.

Known gaps:
- The notification shade and quick settings are system UI and stay reachable.
- Someone can still revoke the overlay permission or force-stop the app from system Settings.

## How strict it is

How the lock is enforced:
- The lock state comes from the clock and saved state, so it applies whether or not you tap the notification.
- The lock survives app restarts.
- The Back button is blocked.
- The notification can't be dismissed.

Android doesn't let a normal app stop you from pressing Home or switching to another app. A full OS-level lock would need kiosk / device-owner mode.

## Code map

- `app/lock.tsx`: the strict proof screen
- `src/lockState.ts`: works out whether a reminder is due and not yet proven
- `src/notifications.ts`: reminder scheduling and the Android channel
- `src/components/CameraProof.tsx`, `NoteProof.tsx`: the two proof methods
- `src/validation.ts`: the note rules
- `src/storage.ts`: settings, proofs and photo saving
