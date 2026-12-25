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

def key(props):
    return props.get('resource-id','').split('/')[-1]

def rect(props):
    return tuple(map(int,re.findall(r'\d+',props['bounds'])))

def assert_message(body):
    # Never satisfy this assertion using the text in the editable input.
    for _ in range(24):
        root=dump()
        rows=[]
        for elem in root.iter('node'):
            if key(elem.attrib).startswith('chat-message-'):
                content=' '.join(n.attrib.get('text','')+' '+n.attrib.get('content-desc','') for n in elem.iter('node'))
                if body in content: rows.append(elem.attrib)
        typed=[e.attrib.get('text','') for e in root.iter('node') if key(e.attrib)=='chat-compose-input']
        if rows and typed and not any(body in t for t in typed):
            print('Verified persisted UI message bubble and cleared composer: '+body)
            return
        time.sleep(1)
    screenshot('failure-message-not-sent')
    raise AssertionError('Message did not become a distinct chat bubble: '+body)

def assert_composer_above_ime(target='chat-compose-input',name='keyboard-insets'):
    for _ in range(15):
        node=find(target); bounds=rect(node)
        state=adb('shell','dumpsys','window').decode(errors='replace')
        ime=[]
        for line in state.splitlines():
            if 'type=ime' in line.lower() and 'visible=true' in line.lower():
                m=re.search(r'frame=\[(\d+),(\d+)\]\[(\d+),(\d+)\]',line,re.I)
                if m and int(m.group(2))>200:ime.append(int(m.group(2)))
        root=dump()
        for e in root.iter('node'):
            attrs=e.attrib
            if 'inputmethod' in attrs.get('package','').lower() and attrs.get('bounds'):
                x,y,x2,y2=rect(attrs)
                if y>200 and y2>y:ime.append(y)
        if ime:
            top=min(ime)
            if bounds[3]<=top and bounds[3]>bounds[1]:
                dest=Path('android-smoke-proof');dest.mkdir(exist_ok=True)
                (dest/(name+'-window.txt')).write_text(state)
                (dest/(name+'-ui.xml')).write_bytes(adb('shell','cat','/sdcard/window.xml'))
                print(f'IME geometry: {target} bottom={bounds[3]}px, keyboard top={top}px')
                return
        time.sleep(.7)
    screenshot('failure-keyboard-overlap')
    raise AssertionError(f'Composer/control {target} not proven above active IME')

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
    assert_composer_above_ime('chat-send')
    screenshot('02a-keyboard')
    tap('chat-send')
    assert_message('AndroidDemo')
    screenshot('03-sent')
    tap('chat-sticker-toggle')
    find('chat-sticker-search-toggle')
    screenshot('04-stickers')
    # Verify real IME -> sticker panel -> IME round-trip, not an offscreen selector.
    tap('chat-sticker-toggle')
    assert_composer_above_ime(name='keyboard-restored')
    screenshot('04a-keyboard-restored')
    adb('shell','input','keyevent','4')
    find('home-tab-album')
    tap('home-tab-album')
    screenshot('05-memories')
    tap('home-tab-map')
    find('map-focus-partner')
    screenshot('06-map')
    Path('android-smoke-proof/gfxinfo.txt').write_bytes(adb('shell','dumpsys','gfxinfo','com.sanlibrk.bizbize','framestats'))
    print('PASS: Android startup, preview, chat send, sticker drawer, memories, map')
