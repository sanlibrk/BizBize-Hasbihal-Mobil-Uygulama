#!/usr/bin/env bash
# Execute on a trusted Mac with the matching Apple Distribution identity already
# installed locally. No key upload, no provisioning downloads, no Apple upload.
set -euo pipefail
umask 077
ROOT="$(git rev-parse --show-toplevel)"
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
cd "$ROOT"
test "$(uname -s)" = Darwin || { echo 'Native Xcode signing requires macOS.' >&2; exit 1; }
: "${BIZBIZE_EXPECTED_SHA:?Approved exact SHA required}"
: "${BIZBIZE_EXPECTED_VERSION:?Expected version required}"
: "${BIZBIZE_EXPECTED_BUILD:?Expected build required}"
: "${BIZBIZE_APPLE_TEAM_ID:?Apple team required}"
: "${BIZBIZE_EXPORT_KIND:=registered-iphone}"
export BIZBIZE_EXPORT_KIND
case "$BIZBIZE_EXPORT_KIND" in
  registered-iphone)
    : "${BIZBIZE_TARGET_DEVICE_ID:?Registered device required}"
    selected_profile="${BIZBIZE_ADHOC_PROFILE:?Existing ad hoc profile required}"
    export_method=release-testing
    output_suffix=iPhone
    ;;
  app-store-package)
    : "${BIZBIZE_IPHONE_TEST_APPROVAL_SHA:?Explicit iPhone test approval for this exact commit required}"
    test "$BIZBIZE_IPHONE_TEST_APPROVAL_SHA" = "$BIZBIZE_EXPECTED_SHA"
    selected_profile="${BIZBIZE_APP_STORE_PROFILE:?Existing App Store profile required}"
    export_method=app-store-connect
    output_suffix=AppStore
    ;;
  *) echo 'Unknown export destination' >&2; exit 1 ;;
esac
: "${BIZBIZE_IOS_OUTPUT:?Absolute private output directory required}"
test "$(git rev-parse HEAD)" = "$BIZBIZE_EXPECTED_SHA"
test -z "$(git status --porcelain --untracked-files=no)"
test "${EXPO_PUBLIC_FIREBASE_PROJECT_ID:-}" = biz-bize-65c02
test "${EXPO_PUBLIC_FIREBASE_USE_EMULATORS:-}" = 0
test "${BIZBIZE_IOS_CHAT_PUSH:-}" = true
test "${BIZBIZE_CHAT_PUSH_TONES:-}" = true
test "${BIZBIZE_PUSH_CONTENT_PREVIEW:-}" = true
test "${BIZBIZE_APNS_ENV:-}" = production
for flag in EXPO_PUBLIC_FIREBASE_PUSH_MEDIA_LABELS \
  EXPO_PUBLIC_FIREBASE_RELEASE_PUSH_QUEUE EXPO_PUBLIC_BIZBIZE_DELIVERY_RECEIPTS \
  EXPO_PUBLIC_BIZBIZE_PAIR_PROFILE EXPO_PUBLIC_BIZBIZE_PHOTO_CAPTION \
  EXPO_PUBLIC_BIZBIZE_SPARK_PRESENCE EXPO_PUBLIC_FIREBASE_CHAT_MUTATIONS \
  EXPO_PUBLIC_FIREBASE_CHAT_REACTIONS EXPO_PUBLIC_FIREBASE_PRIVATE_PHOTOS \
  EXPO_PUBLIC_FIREBASE_VOICE_NOTES EXPO_PUBLIC_FIREBASE_EXTENDED_VOICE_NOTES; do
  [[ "${!flag:-0}" = 1 ]] || { printf 'Required release feature disabled: %s\n' "$flag" >&2; exit 1; }
done
test "${EXPO_PUBLIC_BIZBIZE_VIEW_ONCE:-0}" = 0
test -z "${EXPO_PUBLIC_BIZBIZE_VIEW_ONCE_ORIGIN:-}"
node --test tests/ios-spark-no-view-once.test.mjs
[[ "$selected_profile" = /* && "${BIZBIZE_IOS_OUTPUT}" = /* ]]
temp="$(mktemp -d)"
trap 'rm -rf "$temp"' EXIT
security cms -D -i "$selected_profile" >"$temp/profile.plist"
name="$(/usr/libexec/PlistBuddy -c 'Print :UUID' "$temp/profile.plist")"
[[ "$name" =~ ^[A-Fa-f0-9-]{36}$ ]]
# Match the installed signing identity to the selected profile, including
# legacy iOS Distribution certificates. Do not print keychain contents.
security find-identity -v -p codesigning >"$temp/identities"
identity="$(/usr/bin/python3 - "$temp/profile.plist" "$temp/identities" <<'PY_ID'
import hashlib, plistlib, re, sys
with open(sys.argv[1], 'rb') as file:
    profile = plistlib.load(file)
with open(sys.argv[2], encoding='utf-8') as file:
    installed = set(re.findall(r'^\s*\d+\) ([A-F0-9]{40}) ', file.read(), re.M))
eligible = installed & {hashlib.sha1(cert).hexdigest().upper() for cert in profile.get('DeveloperCertificates', [])}
if len(eligible) != 1:
    raise SystemExit('Exactly one installed signing identity must match the profile')
print(eligible.pop())
PY_ID
)"

find_app() { find "$1" -maxdepth 1 -type d -name '*.app' -print -quit; }
mkdir -p "$HOME/Library/Developer/Xcode/UserData/Provisioning Profiles"
mkdir -p "$HOME/Library/MobileDevice/Provisioning Profiles"
for dir in "$HOME/Library/Developer/Xcode/UserData/Provisioning Profiles" "$HOME/Library/MobileDevice/Provisioning Profiles"; do
  if [[ ! -f "$dir/$name.mobileprovision" ]]; then
    install -m 600 "$selected_profile" "$dir/$name.mobileprovision"
  else
    cmp -s "$selected_profile" "$dir/$name.mobileprovision"
  fi
done
npm ci --no-audit
node -e 'require("./app.config.js")({config:require("./app.json").expo})'
npx expo prebuild --platform ios --no-install
pod install --project-directory=ios
workspace="$(find ios -maxdepth 1 -name '*.xcworkspace' -print -quit)"
test -n "$workspace"
scheme="$(xcodebuild -list -json -workspace "$workspace" | ruby -rjson -e 'puts JSON.parse(STDIN.read).fetch("workspace").fetch("schemes").find { |s| s.gsub(/[^a-z]/i, "").casecmp?("BizBize") }')"
test -n "$scheme"
app_target="$(find ios -maxdepth 1 -type d -name '*.xcodeproj' -exec basename {} .xcodeproj \; | head -1)"
test -n "$app_target"
# Use a profile for the app target only; don't apply it to Pods.
project="ios/$app_target.xcodeproj"
bundle=com.sanlibrk.bizbize
ruby -rxcodeproj - "$project" "$app_target" "$BIZBIZE_APPLE_TEAM_ID" "$name" "$identity" <<'RUBY'
project, target, team, profile, identity = ARGV
p = Xcodeproj::Project.open(project)
t = p.targets.find { |candidate| candidate.name == target }
abort('Application target is missing') unless t && t.product_type == 'com.apple.product-type.application'
c = t.build_configurations.find { |candidate| candidate.name == 'Release' }
abort('Release configuration is missing') unless c
c.build_settings.merge!('CODE_SIGN_STYLE' => 'Manual', 'DEVELOPMENT_TEAM' => team,
                         'CODE_SIGN_IDENTITY' => identity, 'PROVISIONING_PROFILE_SPECIFIER' => profile)
p.save
RUBY
xcodebuild -quiet archive -workspace "$workspace" -scheme "$scheme" -destination 'generic/platform=iOS' \
  -configuration Release -archivePath "$temp/BizBize.xcarchive"
export_profile="$temp/export.plist"
/usr/bin/python3 - "$export_profile" "$bundle" "$name" "$BIZBIZE_APPLE_TEAM_ID" "$export_method" "$identity" <<'PY'
import plistlib,sys
p,b,u,t,method,identity=sys.argv[1:]
with open(p,'wb') as out:
    plistlib.dump({'method':method,'destination':'export','teamID':t,
                   'signingStyle':'manual','signingCertificate':identity,
                   'provisioningProfiles':{b:u},'manageAppVersionAndBuildNumber':False},out)
PY
xcodebuild -quiet -exportArchive -archivePath "$temp/BizBize.xcarchive" \
  -exportPath "$temp/export" -exportOptionsPlist "$export_profile"
ipa="$(find "$temp/export" -maxdepth 1 -name '*.ipa' -print -quit)"
test -n "$ipa"
ditto -x -k "$ipa" "$temp/unzipped"
app="$(find_app "$temp/unzipped/Payload")"
test -n "$app"
python3 "${BASH_SOURCE[0]%/*}/verify-ad-hoc.py" "$app" "$selected_profile"
node scripts/check-archived-notification-tones.mjs "$app"
install -d -m 700 "$BIZBIZE_IOS_OUTPUT"
install -m 600 "$ipa" "$BIZBIZE_IOS_OUTPUT/BizBize-${BIZBIZE_EXPECTED_VERSION}-${BIZBIZE_EXPECTED_BUILD}-${output_suffix}.ipa"
