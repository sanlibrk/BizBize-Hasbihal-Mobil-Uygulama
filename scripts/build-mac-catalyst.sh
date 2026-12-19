#!/usr/bin/env bash
# Compile-only Apple Silicon candidate: no secrets, signing, backend writes, or submission.
set -euo pipefail
cd "$(dirname "$0")/.."
test "$(uname -s)" = Darwin || { echo 'Mac Catalyst requires macOS and Xcode.' >&2; exit 2; }
test ! -e ios || { echo 'Use an isolated checkout with no existing generated ios directory.' >&2; exit 2; }
export BIZBIZE_BUILD_MAC_CATALYST=1 EXPO_NO_TELEMETRY=1 CI=1
node node_modules/expo/bin/cli prebuild --platform ios --no-install

grep -Eq 'SUPPORTS_MACCATALYST = YES;' ios/BizBize.xcodeproj/project.pbxproj
grep -Eq ':mac_catalyst_enabled => true,' ios/Podfile
pod install --project-directory=ios
out="${1:-${TMPDIR:-/tmp}/BizBizeCatalyst}"
mkdir -p "$out"
xcodebuild build -workspace ios/BizBize.xcworkspace -scheme BizBize -configuration Release \
  -destination 'generic/platform=macOS,variant=Mac Catalyst' \
  -derivedDataPath "$out/DerivedData" -resultBundlePath "$out/Build.xcresult" \
  ARCHS=arm64 ONLY_ACTIVE_ARCH=NO CODE_SIGNING_ALLOWED=NO
shopt -s nullglob
apps=("$out"/DerivedData/Build/Products/Release-maccatalyst/*.app)
test "${#apps[@]}" = 1
app="${apps[0]}"
/usr/libexec/PlistBuddy -c 'Print CFBundleIdentifier' "$app/Contents/Info.plist" | grep -Fx com.sanlibrk.bizbize
binary=$(/usr/libexec/PlistBuddy -c 'Print CFBundleExecutable' "$app/Contents/Info.plist")
test "$(xcrun lipo -archs "$app/Contents/MacOS/$binary")" = arm64
xcrun vtool -show-build "$app/Contents/MacOS/$binary" | grep -Eiq 'platform[[:space:]]+(MACCATALYST|6)$'
