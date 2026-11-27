#!/usr/bin/env bash
# Builds a standalone, signed Android APK (no Expo Go, no server needed).
#
# Requirements: JDK 17 (JAVA_HOME), Android SDK (platform 37, build-tools 37.0.0, NDK 27.1.12297006)
#               with ANDROID_HOME set, Node 20+.
# Signing:      put your keystore + signing.properties in app/keystore/ (git-ignored):
#                 KEYSTORE_FILE=anish-financials-release.jks
#                 KEY_ALIAS=anishfin
#                 KEYSTORE_PASSWORD=...
#                 KEY_PASSWORD=...
#               KEEP THESE SAFE: phones only accept updates signed with the same key.
#
# Usage: cd app && ./scripts/build-apk.sh
set -euo pipefail
cd "$(dirname "$0")/.."
APP_DIR=$(pwd)
PROPS="$APP_DIR/keystore/signing.properties"
[ -f "$PROPS" ] || { echo "Missing $PROPS (see comments in this script)"; exit 1; }
# shellcheck disable=SC1090
source "$PROPS"

if [ -f package-lock.json ]; then npm ci --no-audit --no-fund; else npm install --no-audit --no-fund; fi
# regenerate the native android/ project from app.json (it is not committed)
EXPO_OFFLINE=1 CI=1 npx expo prebuild --platform android --no-install

cd android
# Gradle needs JDK 17 (set JAVA_HOME to it). Extra retries help when Maven Central rate-limits.
./gradlew assembleRelease \
  -Dorg.gradle.internal.repository.max.retries=12 \
  -Dorg.gradle.internal.repository.initial.backoff=4000 \
  -PreactNativeArchitectures=arm64-v8a,armeabi-v7a \
  -Pandroid.injected.signing.store.file="$APP_DIR/keystore/$KEYSTORE_FILE" \
  -Pandroid.injected.signing.store.password="$KEYSTORE_PASSWORD" \
  -Pandroid.injected.signing.key.alias="$KEY_ALIAS" \
  -Pandroid.injected.signing.key.password="$KEY_PASSWORD"

VERSION=$(node -p "require('../app.json').expo.version")
mkdir -p "$APP_DIR/../release"
cp app/build/outputs/apk/release/app-release.apk "$APP_DIR/../release/AnishFinancials-v$VERSION.apk"
echo "APK: release/AnishFinancials-v$VERSION.apk"
