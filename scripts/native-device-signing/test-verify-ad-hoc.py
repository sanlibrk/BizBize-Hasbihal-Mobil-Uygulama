import contextlib, datetime as dt, io, os, pathlib, plistlib, runpy, sys, tempfile, unittest
from subprocess import CompletedProcess, CalledProcessError
from unittest.mock import patch
check = pathlib.Path(__file__).with_name('verify-ad-hoc.py')
class NativeSigningGateTests(unittest.TestCase):
 def evaluate(self, *, embedded_changes=None, info_changes=None, entitlement_changes=None, arch=b'arm64', signature_bad=False, kind='registered-iphone'):
  with tempfile.TemporaryDirectory() as tmp:
   d=pathlib.Path(tmp); app=d/'BizBize.app'; app.mkdir(); profile=d/'expected.mobileprovision'; profile.touch()
   info={'CFBundleIdentifier':'com.sanlibrk.bizbize','CFBundleVersion':'14','CFBundleShortVersionString':'0.1.3','UIDeviceFamily':[1,2],'CFBundleExecutable':'BizBize'}
   (app/'Info.plist').write_bytes(plistlib.dumps(info | (info_changes or {})))
   ent={'application-identifier':'TESTTEAM01.com.sanlibrk.bizbize','com.apple.developer.team-identifier':'TESTTEAM01','aps-environment':'production','get-task-allow':False}
   prov={'UUID':'12345678-1234-1234-1234-123456789012','ExpirationDate':dt.datetime(2090,1,1),'ProvisionedDevices':['FIXTURE-DEVICE-ID'],'Entitlements':ent}
   embedded=prov | (embedded_changes or {})
   def tools(args, **kw):
    if args[0]=='security': result=plistlib.dumps(prov if args[-1]==str(profile) else embedded)
    elif args[:2]==('codesign','-d'): result=plistlib.dumps(ent | (entitlement_changes or {}))
    elif args[0]=='xcrun': result=arch
    elif args[:2]==['codesign','--verify']:
     if signature_bad: raise CalledProcessError(1,args)
     result=b''
    else: self.fail('unexpected native call')
    return CompletedProcess(args,0,stdout=result)
   mock_env={'BIZBIZE_EXPORT_KIND':kind,'BIZBIZE_TARGET_DEVICE_ID':'FIXTURE-DEVICE-ID','BIZBIZE_EXPECTED_BUILD':'14','BIZBIZE_EXPECTED_VERSION':'0.1.3','BIZBIZE_APPLE_TEAM_ID':'TESTTEAM01'}
   with patch.dict(os.environ,mock_env,clear=True),patch('sys.argv',[str(check),str(app),str(profile)]),patch('subprocess.run',side_effect=tools),contextlib.redirect_stdout(io.StringIO()) as out:
    runpy.run_path(str(check),run_name='__main__')
    self.assertNotIn(mock_env['BIZBIZE_TARGET_DEVICE_ID'],out.getvalue())
    self.assertIn('passed',out.getvalue())
 def test_valid_fixture(self): self.evaluate()
 def test_wrong_iphone(self):
  with self.assertRaisesRegex(SystemExit,'not registered'): self.evaluate(embedded_changes={'ProvisionedDevices':['OTHER']})
 def test_expired_profile(self):
  with self.assertRaisesRegex(SystemExit,'expired'): self.evaluate(embedded_changes={'ExpirationDate':dt.datetime(2000,1,1)})
 def test_wrong_profile(self):
  with self.assertRaisesRegex(SystemExit,'different profile'): self.evaluate(embedded_changes={'UUID':'OTHER'})
 def test_push_not_production(self):
  with self.assertRaisesRegex(SystemExit,'aps-environment'): self.evaluate(entitlement_changes={'aps-environment':'development'})
 def test_old_build(self):
  with self.assertRaisesRegex(SystemExit,'Wrong application'): self.evaluate(info_changes={'CFBundleVersion':'12'})
 def test_missing_ipad_support(self):
  with self.assertRaisesRegex(SystemExit,'device family'): self.evaluate(info_changes={'UIDeviceFamily':[1]})
 def test_simulator_build(self):
  with self.assertRaisesRegex(SystemExit,'arm64'): self.evaluate(arch=b'x86_64')
 def test_broken_signature(self):
  with self.assertRaises(CalledProcessError): self.evaluate(signature_bad=True)
 def test_store_profile_only(self):
  self.evaluate(kind='app-store-package',embedded_changes={'ProvisionedDevices':[]})
 def test_adhoc_profile_rejected_for_store(self):
  with self.assertRaisesRegex(SystemExit,'must not contain device registrations'): self.evaluate(kind='app-store-package')
 def test_enterprise_profile_rejected(self):
  with self.assertRaisesRegex(SystemExit,'enterprise profile'): self.evaluate(embedded_changes={'ProvisionsAllDevices':True})
if __name__=='__main__': unittest.main(verbosity=2)
