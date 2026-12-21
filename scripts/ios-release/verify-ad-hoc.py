"""Validate an Xcode-exported BizBize ad hoc bundle. Do not print device IDs."""
import os, plistlib, subprocess, sys
from pathlib import Path
EXPECTED_BUNDLE = 'com.sanlibrk.bizbize'

def fail(reason):
    raise SystemExit(reason)

def run(*args):
    return subprocess.run(args, check=True, capture_output=True).stdout

app, signed_profile = Path(sys.argv[1]), Path(sys.argv[2])
kind = os.environ.get('BIZBIZE_EXPORT_KIND','registered-iphone')
target = os.environ.get('BIZBIZE_TARGET_DEVICE_ID')
expected_build = os.environ.get('BIZBIZE_EXPECTED_BUILD')
team = os.environ.get('BIZBIZE_APPLE_TEAM_ID')
if (kind not in {'registered-iphone','app-store-package'} or not all((expected_build, team))
    or (kind == 'registered-iphone' and not target)):
    fail('Expected signing parameters missing')
if not app.is_dir() or not signed_profile.is_file():
    fail('Missing application or designated profile')
profile = plistlib.loads(run('security', 'cms', '-D', '-i', str(signed_profile)))
embedded = plistlib.loads(run('security', 'cms', '-D', '-i', str(app / 'embedded.mobileprovision')))
if profile.get('UUID') != embedded.get('UUID'):
    fail('Xcode embedded a different profile')
import datetime
expiration = embedded.get('ExpirationDate')
if expiration is None or expiration.replace(tzinfo=datetime.timezone.utc) <= datetime.datetime.now(datetime.timezone.utc):
    fail('Provisioning profile expired')
devices = embedded.get('ProvisionedDevices', [])
if embedded.get('ProvisionsAllDevices', False):
    fail('An enterprise profile is not permitted')
if kind == 'registered-iphone':
    actual = {d.upper() for d in devices}
    wanted = {d.strip().upper() for d in target.split(',') if d.strip()}
    if not wanted or not wanted.issubset(actual):
        fail('iPhone not registered in Xcode export profile')
    if wanted != actual or len(devices) != len(wanted):
        fail('Profile contains unexpected devices')
elif devices:
    fail('An App Store profile must not contain device registrations')
ent = plistlib.loads(run('codesign', '-d', '--entitlements', ':-', str(app)))
expected = {'application-identifier': f'{team}.{EXPECTED_BUNDLE}', 'com.apple.developer.team-identifier': team, 'aps-environment': 'production', 'get-task-allow': False}
for k,v in expected.items():
    if ent.get(k)!=v or embedded.get('Entitlements',{}).get(k)!=v:
        fail('Signed app or profile entitlement mismatch: ' + k)
p = plistlib.loads((app / 'Info.plist').read_bytes())
if (p.get('CFBundleIdentifier') != EXPECTED_BUNDLE or p.get('CFBundleVersion') != expected_build
    or p.get('CFBundleShortVersionString') != os.environ.get('BIZBIZE_EXPECTED_VERSION')
    or not {1,2}.issubset(p.get('UIDeviceFamily', []))):
    fail('Wrong application version, build or device family')
if run('xcrun','lipo','-archs',str(app/p['CFBundleExecutable'])).strip() != b'arm64':
    fail('Expected arm64 device executable')
subprocess.run(['codesign','--verify','--deep','--strict','--verbose=2',str(app)],check=True,capture_output=True)
print('Native Apple signature, exact test profile, production APNs and release build passed.')
