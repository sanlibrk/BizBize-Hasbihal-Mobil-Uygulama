#!/usr/bin/env bash
set -euo pipefail
if [[ "$(uname -s)" != Darwin || "$(uname -m)" != arm64 ]]; then
  printf 'This check requires an Apple Silicon Mac with native Xcode.\n' >&2
  exit 2
fi
cd "$(dirname "$0")/../.."
for tool in xcodebuild xcrun xcode-select node npm pod ruby; do
  command -v "$tool" >/dev/null || { printf 'Missing: %s\n' "$tool" >&2; exit 2; }
done
# Refuse to touch native output in an existing mobile checkout.
[[ ! -e ios && ! -L ios ]] || { printf 'Use a fresh, isolated checkout without generated ios/.\n' >&2; exit 2; }
# The preview never imports production config, signs with a real identity, or sends data.
while IFS= read -r name; do
  case "$name" in
    EXPO_PUBLIC_*|BIZBIZE_*|EAS_PROJECT_ID|RCT_*|HERMES_*|REACT_NATIVE_OVERRIDE_HERMES_DIR|USE_HERMES) unset "$name" ;;
  esac
done < <(compgen -e)
export EXPO_NO_DOTENV=1 EXPO_NO_TELEMETRY=1 CI=1
# iOS-only prebuilt Expo and RN libraries cannot substitute for Catalyst slices.
export EXPO_USE_PRECOMPILED_MODULES=0 RCT_USE_PREBUILT_RNCORE=0 RCT_USE_RN_DEP=0
export EXPO_PUBLIC_FIREBASE_PRODUCT=spark-notes
export EXPO_PUBLIC_FIREBASE_VOICE_NOTES=1 EXPO_PUBLIC_FIREBASE_PRIVATE_PHOTOS=1
export EXPO_PUBLIC_BIZBIZE_PHOTO_CAPTION=1 EXPO_PUBLIC_BIZBIZE_DELIVERY_RECEIPTS=1
export EXPO_PUBLIC_FIREBASE_CHAT_REACTIONS=1 EXPO_PUBLIC_FIREBASE_CHAT_MUTATIONS=1
export EXPO_PUBLIC_BIZBIZE_SPARK_PRESENCE=1 EXPO_PUBLIC_BIZBIZE_PAIR_PROFILE=1
export BIZBIZE_IOS_BUNDLE_IDENTIFIER=com.sanlibrk.bizbize.mac.preview
output="$(mktemp -d "${TMPDIR:-/tmp}/bizbize-mac-preview.XXXXXXXX")"
printf 'Mac QA output: %s\n' "$output"
npm ci --no-audit --no-fund
# Catalyst exposes UIKit and AppKit. Reduced motion already uses UIKit there.
# Do not import QuickDraw through AppKit when UIKit provides the feature.
node --input-type=module <<'JS'
import { readFileSync, writeFileSync } from 'node:fs';
const root = 'node_modules/react-native-reanimated';
const version = JSON.parse(readFileSync(root + '/package.json', 'utf8')).version;
if (version !== '4.7.1') throw new Error('Recheck the Catalyst patch for this Reanimated version');
const header = root + '/apple/reanimated/apple/REAReducedMotion.h';
const source = readFileSync(header, 'utf8');
const before = '#endif\n\n#if __has_include(<AppKit/AppKit.h>)';
if (!source.includes('#import <UIKit/UIAccessibility.h>\n' + before) ||
    source.split(before).length !== 2) throw new Error('Unexpected Reanimated accessibility imports');
writeFileSync(header, source.replace(before, '#elif __has_include(<AppKit/AppKit.h>)'));
JS

# VisionKit's modern barcode controller and deferred photo delivery are absent
# on Catalyst. Leave the ordinary camera, legacy barcode and document paths intact.
node --input-type=module <<'JS'
import { readFileSync, writeFileSync } from 'node:fs';
const root = 'node_modules/expo-camera';
const read = (path) => readFileSync(root + '/' + path, 'utf8');
const write = (path, body) => writeFileSync(root + '/' + path, body);
if (JSON.parse(read('package.json')).version !== '58.0.15') {
  throw new Error('Recheck the Catalyst patch for this Expo Camera version');
}
function replaceOnce(body, before, after) {
  if (body.split(before).length !== 2) throw new Error('Unexpected Expo Camera source: ' + before);
  return body.replace(before, () => after);
}
function wrap(body, first, next, opening = '#if !targetEnvironment(macCatalyst)') {
  const start = body.indexOf(first);
  const end = body.indexOf(next, start + first.length);
  if (start < 0 || end < 0 || body.lastIndexOf(first) !== start) {
    throw new Error('Unexpected Expo Camera source: ' + first);
  }
  return body.slice(0, start) + opening + '\n' + body.slice(start, end) + '#endif\n\n' + body.slice(end);
}
let file = 'ios/CameraViewModule.swift';
let source = read(file);
const capability = '      if #available(iOS 16.0, *) { true } else { false }';
source = replaceOnce(source, capability, '      #if targetEnvironment(macCatalyst)\n      false\n      #else\n' + capability + '\n      #endif');
source = wrap(source,
  '    AsyncFunction("launchScanner") { (options: VisionScannerOptions?) in',
  '    AsyncFunction("scanDocumentAsync")',
  '#if targetEnvironment(macCatalyst)\n    AsyncFunction("launchScanner") { (_: VisionScannerOptions?) in\n      throw CameraScannerUnavailableException()\n    }\n    AsyncFunction("dismissScanner") { () -> Void in }\n#else');
source = wrap(source, '  @available(iOS 16.0, *)\n  @MainActor\n  private func launchScanner', '  @available(iOS 13.0, *)\n  @MainActor\n  private func scanDocument');
source = replaceOnce(source, '    if #available(iOS 16.0, *) {\n      if let controller = scannerContext?.controller as? DataScannerViewController {\n        controller.stopScanning()\n      }\n    }\n    scannerContext = nil', '    #if !targetEnvironment(macCatalyst)\n    if #available(iOS 16.0, *) {\n      if let controller = scannerContext?.controller as? DataScannerViewController {\n        controller.stopScanning()\n      }\n    }\n    #endif\n    scannerContext = nil');
write(file, source);
file = 'ios/Current/BarcodeScannerUtils.swift';
write(file, wrap(read(file), '  @available(iOS 16.0, *)\n  static func visionDataScannerObjectToDictionary', '  // iOS reports upc_a'));
file = 'ios/Current/VisionScannerDelegate.swift';
const delegate = read(file);
const delegateBody = '@available(iOS 16.0, *)\nclass VisionScannerDelegate:';
write(file, replaceOnce(delegate, delegateBody, '#if !targetEnvironment(macCatalyst)\n' + delegateBody).trimEnd() + '\n#endif\n');
file = 'ios/Current/CameraSessionManager.swift';
const deferred = '    photoOutput.isAutoDeferredPhotoDeliveryEnabled = false';
write(file, replaceOnce(read(file), deferred, '    #if !targetEnvironment(macCatalyst)\n' + deferred + '\n    #endif'));
JS
npm run typecheck
npm run lint
node --test tools/macos/check-podfile.test.mjs
npx --no-install expo prebuild --platform ios --no-install
# Enable Catalyst on the generated app target before Xcode resolves destinations.
ruby -rxcodeproj <<'RUBY'
projects = Dir['ios/*.xcodeproj']
abort 'Expected one generated Xcode project' unless projects.length == 1
project = Xcodeproj::Project.open(projects.first)
apps = project.native_targets.select { |target| target.product_type == 'com.apple.product-type.application' }
abort 'Expected one generated application target' unless apps.length == 1
apps.first.build_configurations.each do |config|
  config.build_settings['SUPPORTS_MACCATALYST'] = 'YES'
  config.build_settings['SUPPORTS_MAC_DESIGNED_FOR_IPHONE_IPAD'] = 'NO'
  config.build_settings['DERIVE_MACCATALYST_PRODUCT_BUNDLE_IDENTIFIER'] = 'NO'
end
project.save
RUBY
node tools/macos/prepare-podfile.mjs ios/Podfile
pod install --project-directory=ios
workspace="$(find ios -maxdepth 1 -name '*.xcworkspace' -print -quit)"
[[ -n "$workspace" ]]
scheme="$(xcodebuild -list -json -workspace "$workspace" | ruby -rjson -e 'puts JSON.parse(STDIN.read).fetch("workspace").fetch("schemes").find { |s| s.gsub(/[^a-z]/i, "").casecmp?("BizBize") }')"
[[ -n "$scheme" ]]
archive="$output/BizBize-Mac-Preview.xcarchive"
xcodebuild archive -workspace "$workspace" -scheme "$scheme" \
  -destination 'generic/platform=macOS,variant=Mac Catalyst' \
  -configuration Release -archivePath "$archive" \
  SUPPORTS_MACCATALYST=YES DERIVE_MACCATALYST_PRODUCT_BUNDLE_IDENTIFIER=NO \
  ARCHS=arm64 CODE_SIGNING_ALLOWED=NO CODE_SIGNING_REQUIRED=NO
app="$(find "$archive/Products/Applications" -maxdepth 1 -name '*.app' -print -quit)"
[[ -n "$app" ]]
plist="$app/Contents/Info.plist"
identifier="$(/usr/libexec/PlistBuddy -c 'Print :CFBundleIdentifier' "$plist")"
[[ "$identifier" == "$BIZBIZE_IOS_BUNDLE_IDENTIFIER" ]]
binary="$app/Contents/MacOS/$(/usr/libexec/PlistBuddy -c 'Print :CFBundleExecutable' "$plist")"
[[ "$(xcrun lipo -archs "$binary")" == 'arm64' ]]
xcrun vtool -show-build "$binary" | grep -E '^[[:space:]]*platform[[:space:]]+MACCATALYST$'
test -z "$(find "$app" \( -name '*.provisionprofile' -o -name '*.mobileprovision' -o -name '*.p12' -o -name '*.p8' -o -name '*.key' -o -name 'GoogleService-Info.plist' \) -print -quit)"
printf 'Verified ARM64 Mac Catalyst binary: %s\nNot signed, launched, submitted, or released.\n' "$app"
