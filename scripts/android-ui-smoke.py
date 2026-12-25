"""ADB Android UI smoke test using only the existing app's synthetic preview."""
import re
import subprocess
import time
import xml.etree.ElementTree as ET
from pathlib import Path

def adb(*args):
    return subprocess.check_output(['adb',*args],stderr=subprocess.STDOUT)

def dump():
    adb('shell','uiautomator','dump','/sdcard/window.xml')
    return ET.fromstring(adb('shell','cat','/sdcard/window.xml').decode())

def find(target):
    for _ in range(30):
        try:
            root=dump()
            for elem in root.iter('node'):
                props=elem.attrib
                key=props.get('resource-id','').split('/')[-1]
                if target==key or target==props.get('content-desc') or target in props.get('text','') or target in props.get('content-desc',''):
                    return props
        except (subprocess.CalledProcessError,ET.ParseError):
            pass
        time.sleep(1.5)
    try:
        dest=Path('android-smoke-proof')
        dest.mkdir(exist_ok=True)
        (dest/'failure-screen.png').write_bytes(adb('exec-out','screencap','-p'))
        (dest/'failure-ui.xml').write_bytes(adb('shell','cat','/sdcard/window.xml'))
        logs=adb('logcat','-d','-s','AndroidRuntime','ReactNativeJS','ReactNative','ExpoModulesCore')
        (dest/'failure-logcat.txt').write_bytes(logs)
        print(logs.decode(errors='replace')[-14000:])
    except subprocess.CalledProcessError:
        pass
    raise AssertionError(f'Android UI element not found: {target}')

def tap(target):
    item=find(target)
    x1,y1,x2,y2=map(int,re.findall(r'\d+',item['bounds']))
    adb('shell','input','tap',str((x1+x2)//2),str((y1+y2)//2))
    time.sleep(.5)

def screenshot(name):
    dest=Path('android-smoke-proof')
    dest.mkdir(exist_ok=True)
    (dest/(name+'.png')).write_bytes(adb('exec-out','screencap','-p'))

if __name__ == '__main__':
    print(adb('shell','am','start','-W','-n','com.sanlibrk.bizbize/.MainActivity').decode())
    find('Örnek dünyayı keşfet')
    screenshot('01-welcome')
    tap('Örnek dünyayı keşfet')
    tap('home-tab-chat')
    find('chat-compose-input')
    screenshot('02-chat')
    tap('chat-compose-input')
    adb('shell','input','text','AndroidDemo')
    find('chat-send')
    screenshot('02a-keyboard')
    tap('chat-send')
    find('AndroidDemo')
    adb('shell','input','keyevent','4')
    find('AndroidDemo')
    find('home-tab-album')
    screenshot('03-sent')
    tap('chat-sticker-toggle')
    find('chat-sticker-search-toggle')
    screenshot('04-stickers')
    tap('home-tab-album')
    screenshot('05-memories')
    tap('home-tab-map')
    find('map-focus-partner')
    screenshot('06-map')
    Path('android-smoke-proof/gfxinfo.txt').write_bytes(adb('shell','dumpsys','gfxinfo','com.sanlibrk.bizbize','framestats'))
    print('PASS: Android startup, preview, chat send, sticker drawer, memories, map')
