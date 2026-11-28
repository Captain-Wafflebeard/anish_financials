#!/usr/bin/env bash
# Builds a standalone Android APK (no Expo Go, no server). Data is stored in SQLite on the phone.
#
# Requirements: JDK 17 (JAVA_HOME), Android SDK (ANDROID_HOME), Node 20+.
# GitHub Actions runs this automatically: see .github/workflows/build-apk.yml
#
# Signing: for testing, the APK is signed with the built-in debug key, so no setup is needed.
#
# Usage: cd app && ./scripts/build-apk.sh
set -euo pipefail
cd "$(dirname "$0")/.."

if [ -f package-lock.json ]; then npm ci --no-audit --no-fund; else npm install --no-audit --no-fund; fi
# regenerate the native android/ project from app.json (it is not committed)
EXPO_OFFLINE=1 CI=1 npx expo prebuild --platform android --no-install

cd android
./gradlew assembleRelease \
  -Dorg.gradle.internal.repository.max.retries=12 \
  -Dorg.gradle.internal.repository.initial.backoff=4000 \
  -PreactNativeArchitectures=arm64-v8a,armeabi-v7a

VERSION=$(node -p "require('../app.json').expo.version")
mkdir -p ../../release
cp app/build/outputs/apk/release/app-release.apk "../../release/AnishFinancials-v$VERSION.apk"
echo "APK: release/AnishFinancials-v$VERSION.apk"
