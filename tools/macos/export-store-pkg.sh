#!/usr/bin/env bash
# Export a final, already distribution-signed Catalyst archive. No upload.
set -euo pipefail
umask 077
[[ "$(uname -s)/$(uname -m)" == Darwin/arm64 ]] || { echo 'Native Apple Silicon Xcode required' >&2; exit 2; }
[[ $# == 2 ]] || { echo 'Usage: bash export-store-pkg.sh APP.xcarchive PRIVATE_OUTPUT_DIR' >&2; exit 2; }
archive="$1"
out="$2"
[[ "$archive" == /*.xcarchive && -d "$archive" && "$out" == /* && "$out" != / ]]
: "${BIZBIZE_APPLE_TEAM_ID:?Apple distribution team required}"
: "${BIZBIZE_MAC_EXPECTED_VERSION:?App Store version required}"
: "${BIZBIZE_MAC_EXPECTED_BUILD:?App Store build required}"
: "${BIZBIZE_MAC_INSTALLER_IDENTITY:?Mac Installer Distribution identity required}"
[[ "$BIZBIZE_APPLE_TEAM_ID" =~ ^[A-Z0-9]{10}$ ]]
[[ "$BIZBIZE_MAC_EXPECTED_VERSION" =~ ^[0-9]+\.[0-9]+\.[0-9]+$ ]]
[[ "$BIZBIZE_MAC_EXPECTED_BUILD" =~ ^[0-9]+$ ]]
[[ "$BIZBIZE_MAC_INSTALLER_IDENTITY" =~ ^[A-Fa-f0-9]{40}$ ]]
bundle=com.sanlibrk.bizbize
tmp="$(mktemp -d "${TMPDIR:-/tmp}/bizbize-mac-store.XXXXXXXX")"
trap 'rm -rf "$tmp"' EXIT
app_at() {
  local root="$1"
  local matches="$tmp/app-paths"
  find "$root" -type d -name '*.app' -prune -print >"$matches"
  [[ "$(wc -l <"$matches" | tr -d '[:space:]')" == 1 ]]
  cat "$matches"
}
verify_app() {
  local app="$1" plist executable profile
  plist="$app/Contents/Info.plist"
  profile="$app/Contents/embedded.provisionprofile"
  [[ -f "$plist" && -f "$profile" ]]
  executable="$(/usr/libexec/PlistBuddy -c 'Print :CFBundleExecutable' "$plist")"
  [[ "$executable" != */* && -n "$executable" ]]
  [[ "$(xcrun lipo -archs "$app/Contents/MacOS/$executable")" == arm64 ]]
  xcrun vtool -show-build "$app/Contents/MacOS/$executable" >"$tmp/platform"
  grep -Eq '^[[:space:]]*platform[[:space:]]+MACCATALYST$' "$tmp/platform"
  codesign --verify --strict --deep "$app"
  codesign -dvv --extract-certificates="$tmp/cert-" "$app" 2>"$tmp/signer"
  grep -qx "TeamIdentifier=$BIZBIZE_APPLE_TEAM_ID" "$tmp/signer"
  grep -q '^Authority=Apple Distribution:' "$tmp/signer"
  codesign -d --entitlements :- "$app" >"$tmp/entitlements.plist" 2>/dev/null
  security cms -D -i "$profile" >"$tmp/profile.plist"
  /usr/bin/python3 - "$plist" "$tmp" "$bundle" "$BIZBIZE_APPLE_TEAM_ID" "$BIZBIZE_MAC_EXPECTED_VERSION" "$BIZBIZE_MAC_EXPECTED_BUILD" <<'PY'
from datetime import datetime, timezone
from pathlib import Path
import plistlib, sys

info, tmp, bundle, team, version, build = sys.argv[1:]
tmp = Path(tmp)
def read(path):
    return plistlib.loads(Path(path).read_bytes())

i = read(info)
p = read(tmp / 'profile.plist')
e = read(tmp / 'entitlements.plist')
signed = (tmp / 'cert-0').read_bytes()
app_id = f'{team}.{bundle}'
assert (i['CFBundleIdentifier'], i['CFBundleShortVersionString'], i['CFBundleVersion']) == (bundle, version, build), 'Wrong app or version'
assert 'OSX' in p['Platform'] and team in p['TeamIdentifier'], 'Wrong profile platform/team'
assert signed in p['DeveloperCertificates'], 'Certificate/profile mismatch'
assert p['ExpirationDate'].replace(tzinfo=timezone.utc) > datetime.now(timezone.utc), 'Profile expired'
assert not p.get('ProvisionedDevices') and not p.get('ProvisionsAllDevices'), 'Not an App Store profile'
for ent in (e, p['Entitlements']):
    assert ent.get('com.apple.application-identifier', ent.get('application-identifier')) == app_id, 'Wrong application identifier'
    assert all(not ent.get(k) for k in ('get-task-allow', 'com.apple.security.get-task-allow', 'com.apple.security.temporary-exception.files.absolute-path.read-write')), 'Unexpected broad or debug entitlement'
assert e.get('com.apple.security.app-sandbox') is True, 'Sandbox not enabled'
assert e.get('com.apple.security.network.client') is True and not e.get('com.apple.security.network.server'), 'Wrong network permissions'
for ent in (e, p['Entitlements']):
    assert ent.get('com.apple.developer.aps-environment', ent.get('aps-environment')) == 'production', 'Not production push'
PY
  [[ -z "$(find "$app" -type f \( -iname '*.p12' -o -iname '*.p8' -o -iname '*.key' -o -iname '*fixture*swift' \) -print -quit)" ]]
}
[[ -d "$archive/Products/Applications" ]]
original="$(app_at "$archive/Products/Applications")"
verify_app "$original"
profile="$(/usr/libexec/PlistBuddy -c 'Print :UUID' "$tmp/profile.plist")"
/usr/bin/python3 - "$tmp/opts.plist" "$bundle" "$profile" <<'PY'
import os, plistlib, sys
path, bundle, profile = sys.argv[1:]
with open(path, 'wb') as f:
    plistlib.dump({
        'method': 'app-store-connect', 'destination': 'export', 'signingStyle': 'manual',
        'teamID': os.environ['BIZBIZE_APPLE_TEAM_ID'],
        'signingCertificate': 'Apple Distribution',
        'installerSigningCertificate': os.environ['BIZBIZE_MAC_INSTALLER_IDENTITY'],
        'provisioningProfiles': {bundle: profile},
        'manageAppVersionAndBuildNumber': False,
    }, f)
PY
xcodebuild -exportArchive -archivePath "$archive" -exportPath "$tmp/export" -exportOptionsPlist "$tmp/opts.plist"
shopt -s nullglob
packages=("$tmp/export/"*.pkg)
[[ ${#packages[@]} == 1 ]]
pkgutil --check-signature "${packages[0]}" >"$tmp/pkg-signature"
grep -Eq '1\.[[:space:]]+3rd Party Mac Developer Installer:' "$tmp/pkg-signature"
grep -Fq "($BIZBIZE_APPLE_TEAM_ID)" "$tmp/pkg-signature"
pkgutil --expand-full "${packages[0]}" "$tmp/expanded"
exported="$(app_at "$tmp/expanded")"
verify_app "$exported"
install -d -m 700 "$out"
pkg="$out/BizBize-${BIZBIZE_MAC_EXPECTED_VERSION}-${BIZBIZE_MAC_EXPECTED_BUILD}-Mac-Store.pkg"
[[ ! -e "$pkg" ]]
install -m 600 "${packages[0]}" "$pkg"
echo 'Mac Store package exported and verified. No upload performed.'
