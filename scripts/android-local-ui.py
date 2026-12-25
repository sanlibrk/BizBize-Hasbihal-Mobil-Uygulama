"""Native Android local Firebase smoke, synthetic accounts only; no live data."""
import time
import subprocess
import re
from importlib.machinery import SourceFileLoader
from pathlib import Path
helpers=SourceFileLoader('android_ui_helpers',str(Path(__file__).with_name('android-ui-smoke.py'))).load_module()
adb,find,tap,screenshot=helpers.adb,helpers.find,helpers.tap,helpers.screenshot
assert_message,assert_composer_above_ime=helpers.assert_message,helpers.assert_composer_above_ime
package='com.sanlibrk.bizbize'
adb('shell','pm','grant',package,'android.permission.CAMERA')
adb('shell','pm','grant',package,'android.permission.RECORD_AUDIO')
adb('shell','pm','grant',package,'android.permission.READ_MEDIA_IMAGES')
adb('shell','am','start','-n',package+'/.MainActivity')
tap('Zaten hesabım var')
tap('sen@ornek.com')
adb('shell','input','text','deniz@example.invalid')
tap('En az 8 karakter')
adb('shell','input','text','ClassroomDemo2026!')
adb('shell','input','keyevent','4')
tap('Giriş yap')
find('chat-compose-input')
find('FIREBASE EMÜLATÖRÜ')
screenshot('07-local-pair')
tap('chat-compose-input')
adb('shell','input','text','AndroidFirebaseNative')
assert_composer_above_ime('chat-send',name='local-keyboard-insets')
tap('chat-send')
assert_message('AndroidFirebaseNative')
adb('shell','input','keyevent','4')
screenshot('08-local-message')
# The real app records, validates and uploads bounded AAC; permission is granted
# only to the disposable Android emulator. Emulated microphone audio can be silent.
tap('chat-voice-control')
# The recording timer updates every 250ms. UIAutomator waits for idle and can
# block until the actual 5-minute cap. Tap the modal's stationary centre stop
# control from the current Pixel_7 display geometry (64dp above bottom).
time.sleep(5)
screenshot('09a-local-recording-active')
width,height=map(int,re.findall(r'(\d+)x(\d+)',adb('shell','wm','size').decode())[-1])
density=int(re.findall(r':\s*(\d+)',adb('shell','wm','density').decode())[-1])/160
adb('shell','input','tap',str(width//2),str(height-round(64*density)))
find('Ses kaydını gönder')
screenshot('09-local-recording')
tap('chat-voice-action')
find('chat-voice-play')
screenshot('10-local-voice-sent')
subprocess.check_call(['node','scripts/android-local-smoke.mjs','--after-text-voice'])
tap('private-photo-pick')
# Wait for CameraView.onCameraReady, not just the disabled shutter's presence.
for _ in range(30):
    capture=find('chat-camera-capture')
    if capture.get('enabled')=='true':
        break
    time.sleep(1)
else:
    screenshot('failure-camera-not-ready')
    raise AssertionError('native camera never reported ready')
screenshot('11-local-camera')
tap('chat-camera-capture')
find('photo-editor-crop')
tap('photo-editor-crop')
tap('1:1')
find('photo-editor-confirm')
screenshot('12-local-editor')
tap('photo-editor-confirm')
find('private-photo-open')
screenshot('13-local-photo-sent')
tap('private-photo-open')
find('photo-gallery-save')
screenshot('13a-local-photo-fullscreen')
tap('photo-gallery-save')
find('Galeriye kaydedildi.')
tap('photo-fullscreen-close')
tap('home-tab-album')
screenshot('14-local-memories')
print('PASS: native Firebase sign-in, paired text, voice recording/send, camera crop/send, memories')
