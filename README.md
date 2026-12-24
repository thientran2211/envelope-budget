# Envelope Budget

A zero-dependency, bilingual (English / Vietnamese) envelope budgeting app for organizing monthly income into categories (Rent, Food, Utilities, Entertainment, and custom envelopes), logging expenses, converting USD ↔ VND at the current exchange rate, and tracking remaining vs. over-budget amounts.

## Features

- **Monthly Income & Envelopes**: Log income sources, allocate monthly budgets to categories, and track remaining or over-budget amounts in real time with exact integer-cent math.
- **English (`EN · $`) & Vietnamese (`VI · ₫`) Toggle**: Instantly switch languages and convert amounts between USD and VND using the live exchange rate (with manual override and offline fallback).
- **Mobile-Ready & PWA Support**: Responsive 2×2 KPI summary, floating mobile quick-add bar, bottom-sheet dialogs, and offline service worker support.
- **Native Android App (Capacitor)**: Packaged into a standalone Android `.apk` (`com.envelopebudget.app`).

## Running the Web App

Open `index.html` in a browser, or serve locally with PowerShell:
```powershell
powershell -ExecutionPolicy Bypass -File .\serve.ps1
```
Then visit `http://127.0.0.1:8080`.

## Running Unit Tests

Open `tests.html` in your browser (or visit `http://127.0.0.1:8080/tests.html` while running `serve.ps1`).

## Building the Android APK (Capacitor)

1. Sync web assets into the Capacitor Android project:
   ```powershell
   powershell -ExecutionPolicy Bypass -File .\scripts\sync-www.ps1
   .\node_modules\.bin\cap.cmd copy android
   ```
2. Build the signed release APK (or debug APK):
   ```powershell
   cd android
   .\gradlew.bat assembleRelease
   ```
   Output APK: `android\app\build\outputs\apk\release\app-release.apk`
