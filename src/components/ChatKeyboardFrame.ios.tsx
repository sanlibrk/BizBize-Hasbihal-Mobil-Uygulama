import { useState, type ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { KeyboardGestureArea, KeyboardProvider, useReanimatedKeyboardAnimation } from 'react-native-keyboard-controller';
import Animated, { useAnimatedStyle } from 'react-native-reanimated';
import type { ChatKeyboardFrameProps } from './ChatKeyboardFrame';

export const CHAT_COMPOSER_NATIVE_ID = 'bizbize-chat-composer';

function Dock({ children, navigation }: Pick<ChatKeyboardFrameProps, 'children' | 'navigation'>) {
  const { bottom } = useSafeAreaInsets();
  const [navHeight, setNavHeight] = useState(66);
  const { height } = useReanimatedKeyboardAnimation();
  const dock = useAnimatedStyle(() => ({
    // The root already reserves the bottom safe area. The nav and keyboard
    // share the same space; adding them creates a gap above the keys.
    paddingBottom: Math.max(navHeight, -height.value - bottom),
  }), [bottom, navHeight]);
  return <View style={styles.frame}>
    <View style={styles.navigation} onLayout={e => setNavHeight(e.nativeEvent.layout.height)}>{navigation}</View>
    <Animated.View style={[styles.frame, dock]} pointerEvents="box-none">{children}</Animated.View>
  </View>;
}

export function ChatKeyboardFrame({ children, navigation, interactive }: ChatKeyboardFrameProps) {
  if (!interactive) return <View style={styles.frame}>{children}{navigation}</View>;
  return <KeyboardProvider preload={false}><Dock navigation={navigation}>{children}</Dock></KeyboardProvider>;
}

export function ChatKeyboardGesture({ children, composerHeight }: { children: ReactNode; composerHeight: number }) {
  return <KeyboardGestureArea style={styles.frame} interpolator="ios" offset={composerHeight}
    textInputNativeID={CHAT_COMPOSER_NATIVE_ID}>{children}</KeyboardGestureArea>;
}

const styles = StyleSheet.create({
  frame: { flex: 1 },
  navigation: { position: 'absolute', left: 0, right: 0, bottom: 0 },
});
