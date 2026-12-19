import { useEffect, useRef, useState, type ComponentRef } from 'react';
import { Keyboard, StyleSheet, View, type KeyboardEvent } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { KeyboardProvider, useReanimatedKeyboardAnimation } from 'react-native-keyboard-controller';
import Animated, { useAnimatedStyle, useSharedValue } from 'react-native-reanimated';
import type { ChatKeyboardFrameProps } from './ChatKeyboardFrame';

export const CHAT_COMPOSER_NATIVE_ID = 'bizbize-chat-composer';

function Dock({ children, navigation }: Pick<ChatKeyboardFrameProps, 'children' | 'navigation'>) {
  const { bottom } = useSafeAreaInsets();
  const [navHeight, setNavHeight] = useState(66);
  const frame = useRef<ComponentRef<typeof View>>(null);
  const openInset = useSharedValue(-1);
  const { height, progress } = useReanimatedKeyboardAnimation();
  useEffect(() => {
    // Keyboard/controller height and the safe-area root do not necessarily
    // share an origin (sheet, keyboard type, or multitasking). Resolve the
    // native screen-frame intersection once; drive every drag frame on UI.
    let revision = 0;
    function track(event: KeyboardEvent) {
      const keyboard = event.endCoordinates;
      if (keyboard.height <= 0) return;
      const request = ++revision;
      frame.current?.measureInWindow((x, y, width, frameHeight) => {
        if (request !== revision || !frameHeight || !width) return;
        const bottomEdge = y + frameHeight;
        const intersects = keyboard.screenY < bottomEdge && keyboard.screenY + keyboard.height >= bottomEdge
          && keyboard.screenX < x + width && keyboard.screenX + keyboard.width > x;
        if (intersects) openInset.value = Math.max(0, bottomEdge - keyboard.screenY);
      });
    }
    const start = Keyboard.addListener('keyboardWillShow', track);
    const change = Keyboard.addListener('keyboardWillChangeFrame', track);
    const settle = Keyboard.addListener('keyboardDidShow', track);
    const hidden = Keyboard.addListener('keyboardDidHide', () => { revision++; openInset.value = -1; });
    return () => { revision++; start.remove(); change.remove(); settle.remove(); hidden.remove(); };
  }, [openInset]);
  const dock = useAnimatedStyle(() => {
    const drag = Math.max(0, Math.min(1, progress.value));
    const keyboardInset = openInset.value >= 0
      ? openInset.value * drag : -height.value - bottom;
    return { paddingBottom: Math.max(navHeight, keyboardInset) };
  }, [bottom, navHeight]);
  return <View ref={frame} collapsable={false} testID="chat-keyboard-frame" style={styles.frame}>
    <Animated.View style={[styles.frame, dock]} pointerEvents="box-none">{children}</Animated.View>
    <View style={styles.navigation} onLayout={e => setNavHeight(e.nativeEvent.layout.height)}>{navigation}</View>
  </View>;
}

export function ChatKeyboardFrame({ children, navigation, interactive }: ChatKeyboardFrameProps) {
  if (!interactive) return <View style={styles.frame}>{children}{navigation}</View>;
  return <KeyboardProvider preload={false}><Dock navigation={navigation}>{children}</Dock></KeyboardProvider>;
}

const styles = StyleSheet.create({
  frame: { flex: 1 },
  navigation: { position: 'absolute', left: 0, right: 0, bottom: 0 },
});
