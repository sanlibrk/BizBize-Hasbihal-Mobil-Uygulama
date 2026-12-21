#!/usr/bin/env bash
set -euo pipefail
[[ "$(uname -s)/$(uname -m)" == Darwin/arm64 ]]
[[ "${CM_BRANCH:-}" == qa/macos-codemagic-storefront-1222 ]]
: "${CM_BUILD_DIR:?}"
cd "$CM_BUILD_DIR"
export RUNNER_TEMP="$(mktemp -d "${TMPDIR:-/tmp}/bizbize-storefront.XXXXXXXX")"
trap 'rm -rf "$RUNNER_TEMP"' EXIT
set -euo pipefail
git fetch --no-tags --depth=1 origin refs/heads/qa/storefront-mobile-capture
fixture=scripts/prepare-ios-store-capture.py
suite=tests/ios-store-screenshots.swift
test "$(git rev-parse "FETCH_HEAD:$fixture")" = e1631b85bdbba2f8225f5f6b985ac8063f240a9a
test "$(git rev-parse "FETCH_HEAD:$suite")" = c29646e9d43b39be0c1463dae1a946b000d02d78
git show "FETCH_HEAD:$fixture" > "$RUNNER_TEMP/prepare-bizbize-fixture.py"
BIZBIZE_STORE_CAPTURE_FIXTURE=ci-simulator-only python3 "$RUNNER_TEMP/prepare-bizbize-fixture.py"
mkdir -p tests
git show "FETCH_HEAD:$suite" | sed -e '/XCUIDevice.shared.orientation/d' -e 's/XCUIScreen.main.screenshot()/app.windows.firstMatch.screenshot()/' > tests/mac-store-screenshots.swift

set -euo pipefail
# The modified script runs only in this disposable test checkout.
python3 - <<'PY'
from pathlib import Path
p = Path("tools/macos/archive-catalyst-preview.sh")
text = p.read_text()
start = text.index('archive="$output/')
p.write_text(text[:start] + r"""
ruby -r xcodeproj <<'RUBY'
path = Dir['ios/*.xcodeproj'].first or abort 'No generated Xcode project'
project = Xcodeproj::Project.open(path)
app = project.targets.find { |t| t.product_type == 'com.apple.product-type.application' } or abort 'No app target'
ui = project.new_target(:ui_test_bundle, 'BizBizeMacStoreQA', :ios, nil)
ui.add_dependency(app)
ui.build_configurations.each do |config|
  config.build_settings.merge!({
    'PRODUCT_NAME' => 'BizBizeMacStoreQA',
    'PRODUCT_BUNDLE_IDENTIFIER' => 'com.sanlibrk.bizbize.mac.preview.uitests',
    'GENERATE_INFOPLIST_FILE' => 'YES',
    'TARGETED_DEVICE_FAMILY' => '1,2',
    'SWIFT_VERSION' => '5.0', 'TEST_TARGET_NAME' => app.name,
    'SUPPORTS_MACCATALYST' => 'YES',
    'DERIVE_MACCATALYST_PRODUCT_BUNDLE_IDENTIFIER' => 'NO'
  })
end
ui.source_build_phase.add_file_reference(project.main_group.new_file('../tests/mac-store-screenshots.swift'))
project.save
test_scheme = Xcodeproj::XCScheme.new
test_scheme.configure_with_targets(app, ui)
test_scheme.test_action.build_configuration = 'Release'
test_scheme.save_as(path, 'BizBizeMacStoreQA', true)
RUBY
# Build once, then verify the actual launch target before XCTest.
derived="$RUNNER_TEMP/bizbize-mac-ui-derived"
destination='platform=macOS,variant=Mac Catalyst,arch=arm64'
xcodebuild -quiet build-for-testing -workspace "$workspace" -scheme BizBizeMacStoreQA \
  -destination "$destination" -derivedDataPath "$derived" \
  -configuration Release -parallel-testing-enabled NO \
  SUPPORTS_MACCATALYST=YES DERIVE_MACCATALYST_PRODUCT_BUNDLE_IDENTIFIER=NO \
  ARCHS=arm64 CODE_SIGNING_ALLOWED=YES CODE_SIGN_IDENTITY=- CODE_SIGNING_REQUIRED=NO
products="$derived/Build/Products"
shopt -s nullglob
runs=("$products"/*.xctestrun)
apps=("$products"/Release-maccatalyst/BizBize.app)
[[ ${#runs[@]} -eq 1 && ${#apps[@]} -eq 1 && -d "${apps[0]}" ]]
app="${apps[0]}"
exe="$(/usr/libexec/PlistBuddy -c 'Print :CFBundleExecutable' "$app/Contents/Info.plist")"
[[ -n "$exe" && "$exe" != */* ]]
binary="$(cd "$app/Contents/MacOS" && pwd -P)/$exe"
[[ -f "$binary" && -x "$binary" ]]
test "$(xcrun lipo -archs "$binary")" = arm64
# The vendor framework's copy may retain a stale seal on a Catalyst build.
# Narrowly repair this one disposable QA bundle, then enforce strict verification.
if ! codesign --verify --deep --strict "$app" >"$RUNNER_TEMP/mac-signature-check.log" 2>&1; then
  cat "$RUNNER_TEMP/mac-signature-check.log"
  hermes="$app/Contents/Frameworks/hermesvm.framework"
  grep -Fxq "In subcomponent: $hermes" "$RUNNER_TEMP/mac-signature-check.log"
  [[ -d "$hermes" && ! -L "$hermes" ]]
  if [[ -d "$hermes/Versions" ]]; then
    versions=()
    for candidate in "$hermes/Versions/"*; do
      [[ -d "$candidate" && ! -L "$candidate" ]] && versions+=("$candidate")
    done
    [[ ${#versions[@]} -eq 1 ]]
    codesign --force --sign - --timestamp=none "${versions[0]}"
  else
    codesign --force --sign - --timestamp=none "$hermes"
  fi
  codesign --verify --strict "$hermes"
  codesign --force --sign - --timestamp=none \
    --preserve-metadata=identifier,entitlements,flags,runtime "$app"
  echo 'Re-signed embedded Hermes and sealed the disposable fixture app'
fi
codesign --verify --deep --strict "$app"
# Store concrete Catalyst app and test-root paths. Never synthesize or skip a required test.
python3 - "${runs[0]}" "$app" <<'TESTCONFIG'
import pathlib, plistlib, sys
run, app = map(pathlib.Path, sys.argv[1:])
data = plistlib.loads(run.read_bytes())
configs = data.get('TestConfigurations')
targets = [t for c in configs for t in c['TestTargets']] if configs else list(data.values())
matches = [t for t in targets if isinstance(t, dict) and t.get('UITargetAppPath')]
if len(matches) != 1:
    raise SystemExit('Expected one explicit Catalyst UI automation target')
target = matches[0]
if pathlib.Path(target['UITargetAppPath']).name != app.name:
    raise SystemExit('Unexpected app referenced by Catalyst UI test')
target['UITargetAppPath'] = str(app.resolve(strict=True))
host = target.get('TestHostPath')
if not host or not pathlib.Path(host.replace('__TESTROOT__', str(run.parent))).exists():
    raise SystemExit('Catalyst UI test runner bundle does not exist')
run.write_bytes(plistlib.dumps(data))
print('Verified separate Catalyst app and UI test runner paths')
TESTCONFIG
# Register the exact disposable bundle with Launch Services by opening it once,
# as in the passing Mac smoke workflow, then explicitly stop only that app.
open -n "$app"
pid=""
for i in {1..20}; do
  pid="$(ps -axww -o pid=,command= | awk -v app="$binary" '{ pid=$1; sub(/^[[:space:]]*[0-9]+[[:space:]]+/, ""); if ($0 == app || index($0, app " ") == 1) { print pid; exit } }')"
  [[ -n "$pid" ]] && break
  sleep 1
done
[[ -n "$pid" ]] || { echo 'Catalyst fixture app did not launch independently'; exit 1; }
kill "$pid"
for i in {1..10}; do
  kill -0 "$pid" 2>/dev/null || break
  sleep 1
done
if kill -0 "$pid" 2>/dev/null; then echo 'Fixture app did not exit before XCTest'; exit 1; fi
echo 'Catalyst fixture app launched and exited before XCTest'
xcodebuild -quiet test-without-building -xctestrun "${runs[0]}" \
  -destination "$destination" -parallel-testing-enabled NO \
  -resultBundlePath "$RUNNER_TEMP/BizBize-MacStoreQA.xcresult"
""")
PY
bash tools/macos/archive-catalyst-preview.sh

set -euo pipefail
out="$RUNNER_TEMP/bizbize-mac-store"
mkdir -p "$out"
xcrun xcresulttool export attachments --path "$RUNNER_TEMP/BizBize-MacStoreQA.xcresult" --output-path "$RUNNER_TEMP/mac-test-attachments"
python3 - "$RUNNER_TEMP/mac-test-attachments" "$out" <<'PY'
import hashlib, json, pathlib, shutil, struct, sys
src, out = map(pathlib.Path, sys.argv[1:])
expected = {"01-chat-and-voice", "02-stickers", "03-photo", "04-map", "05-memory", "06-shared-task", "07-profiles"}
hashes = set()
for test in json.loads((src / "manifest.json").read_text()):
    for a in test["attachments"]:
        title = a.get("suggestedHumanReadableName", "")
        scene = next((s for s in expected if title.startswith("store-" + s)), None)
        if not scene:
            continue
        p = src / pathlib.Path(a["exportedFileName"]).name
        b = p.read_bytes()
        assert b[:8] == b"\x89PNG\r\n\x1a\n"
        w, h = struct.unpack(">II", b[16:24])
        assert w > 300 and h > 300
        digest = hashlib.sha256(b).digest()
        assert digest not in hashes, scene
        hashes.add(digest)
        assert not (out / (scene + ".png")).exists(), scene
        shutil.copyfile(p, out / (scene + ".png"))
        print(f"{scene}: {w}x{h}")
assert {p.stem for p in out.glob("*.png")} == expected
PY

mkdir -p "$CM_BUILD_DIR/mac-synthetic-artifacts"
cp "$RUNNER_TEMP/bizbize-mac-store/"*.png "$CM_BUILD_DIR/mac-synthetic-artifacts/"
