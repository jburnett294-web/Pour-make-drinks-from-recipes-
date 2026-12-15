# Pour on Android

The app is a web app, so the phone version is the same code wrapped in a small
Android shell (Capacitor). The page is built into **one self-contained HTML file**
(`mobile/www/index.html`, about 910 KB) with all its CSS and JavaScript inside it,
and that file ships in the APK.

## What is already in the repo

| Path | What it is |
| --- | --- |
| `mobile/index.html`, `mobile/main.tsx` | The phone entry point: mounts the Pour screen with no router and no server. |
| `vite.mobile.config.ts` | The single-file build. It also sets the public Advanced API address, because the APK has no server of its own. |
| `capacitor.config.json` | App id `app.pour.drinks`, name **Pour - Drinks from recipes (Alpha 1.0)**, web dir `mobile/www`. |
| `android/` | The generated Android project. |

## Build the APK

You need **JDK 21** and the **Android SDK** (Android Studio installs both).
JDK 17 does not work: the build fails with "invalid source release: 21".
Point `ANDROID_HOME` at the SDK, then:

```sh
npm install
npm run apk
```

That rebuilds the single page, copies it into the Android project, and compiles a
debug APK to:

```
android/app/build/outputs/apk/debug/app-debug.apk
```

Install it on a phone with the file manager, or with `adb install app-debug.apk`.
A debug APK is signed with a throwaway key, which is fine for your own phone; a
release build for the Play Store needs your own signing key.

## Building it in Android Studio instead

1. Open **Android Studio → File → Open** and choose the `android` folder (not the
   project root). Studio downloads Gradle and the SDK pieces it needs on first open.
2. Let it finish "Gradle sync" (a progress bar at the bottom; first time is a few
   minutes).
3. **Build → Build App Bundle(s) / APK(s) → Build APK(s)**. When it finishes, click
   the "locate" link in the notification, or find the file at
   `android/app/build/outputs/apk/debug/app-debug.apk`.
4. To run it straight onto a phone plugged in by USB: enable **Developer options →
   USB debugging** on the phone, then press the green ▶ in Studio.

The project targets Android 17 (API 37) and runs on Android 8.0 and newer. If Studio
ever complains that the SDK platform is missing, it offers an "Install missing
platform" link — click it.

Run `npm run build:mobile` after changing the app, so the page inside the APK is
current, then rebuild in Studio.

`npm run apk` uses `gradlew.bat` on Windows and `./gradlew` on Linux and macOS,
so the same command works on every system.

## After any change to the app

Run `npm run apk` again. It is the whole pipeline: web build, copy, compile,
and copy the APK to both websites. The new file goes to
`app-site/assets/pour-alpha-1.0-polish.apk` (the landing page download) and
`apk-site/pour-alpha-1.0-polish.apk` (the download page), the web bundle goes
to `app-site/assets/index.html`, and the size on the download page is updated.
Run `npm run sync-apk` to copy the built APK and bundle again without a
rebuild. Files on the live sites change only after both preview sites are
deployed again (`app-manifest.json` and `apk-manifest.json`). Check that the
served APK matches the built one with `sha256sum`.

## Checking the phone build without Android

`mobile/www/index.html` is a complete app on its own. Serve that folder and open
it in Chrome's device toolbar to see exactly what the APK shows:

```sh
cd mobile/www && npx http-server -p 4180
```
