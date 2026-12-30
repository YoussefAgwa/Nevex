# NEVEX Doctor APK — Standalone Android Project

Built in a **separate `mobile-apk/` folder** so neither the PC version (`client/`, `server/`, `storage/`) nor the mobile web preview (`mobile/`) was modified.

## What's Inside
- **Identical 4-tab Doctor Mobile app** (Dashboard, Schedule Management with Daily/Weekly/Monthly views, Clinic & Patient Management with clickable profiles, Revenue & Financial Accounts with Expenses & Security/Hide PIN)
- **Full-screen Android WebView configuration** (`base: './'`, no desktop phone bezel, dark slate status bar)
- **Capacitor Android project** (`android/` directory, `appId: com.nevex.doctor`, `appName: NEVEX Doctor`)
- **Automated APK build workflow** (`.github/workflows/build-apk.yml`) for building the `.apk` in the cloud with GitHub Actions without installing Android Studio
- **Local Windows build script** (`build-apk.ps1`) that puts portable JDK + Android SDK tools on `D:\` (avoiding filling up `C:`) and compiles `NEVEX-Doctor-debug.apk`

## Build the `.apk`

### Option A — Automated Local Build (PowerShell, installs portable tools on `D:\` only if missing)
```powershell
cd "D:\Self Projects\NEVEX\mobile-apk"
.\build-apk.ps1
```
Output APK: `mobile-apk\NEVEX-Doctor-debug.apk` (copied from `android\app\build\outputs\apk\debug\app-debug.apk`).

### Option B — Android Studio
```bash
cd mobile-apk
npm run cap:sync
npm run cap:open
```
In Android Studio: **Build → Build Bundle(s) / APK(s) → Build APK(s)**.

### Option C — GitHub Actions (Zero Local Install)
Push `mobile-apk/` to a GitHub repository and run the **Build Android APK** workflow (`.github/workflows/build-apk.yml`). Download `NEVEX-Doctor-debug-apk` from the workflow Artifacts tab.

## Security & Data Note
Uses the same standalone `localStorage` clinic dataset as `mobile/` (`nevex_doctor_mobile_v1`). Default demo PIN for Financial Privacy Lock is `1234` (editable inside **Finance → Security Shield**).
