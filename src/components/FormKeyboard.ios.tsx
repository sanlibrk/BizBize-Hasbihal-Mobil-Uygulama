import { useState, type ReactNode } from 'react';
import { View, type ScrollViewProps } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { KeyboardGestureArea, KeyboardProvider, useReanimatedKeyboardAnimation } from 'react-native-keyboard-controller';
import Animated, { useAnimatedStyle } from 'react-native-reanimated';
import type { FormKeyboardFrameProps } from './FormKeyboard';

export const formKeyboardScroll = {
  keyboardDismissMode: 'interactive',
  keyboardShouldPersistTaps: 'handled',
  automaticallyAdjustKeyboardInsets: true,
  alwaysBounceVertical: true,
} satisfies Partial<ScrollViewProps>;

function Frame({ style, bottomAlreadyReserved, ...props }: FormKeyboardFrameProps) {
  const insetsAtRoot = useSafeAreaInsets();
  const bottom = bottomAlreadyReserved ? insetsAtRoot.bottom : 0;
  const { height } = useReanimatedKeyboardAnimation();
  const insets = useAnimatedStyle(() => ({ paddingBottom: Math.max(0, -height.value - bottom) }), [bottom]);
  return <Animated.View {...props} style={[style, insets]} />;
}

export function FormKeyboardFrame(props: FormKeyboardFrameProps) {
  return <KeyboardProvider preload={false}><Frame {...props} /></KeyboardProvider>;
}

export function FormKeyboardGesture({ children, inputID, offset }: { children: ReactNode; inputID: string; offset?: number }) {
  const [height, setHeight] = useState(0);
  return <KeyboardGestureArea interpolator="ios" offset={offset ?? height} textInputNativeID={inputID}>
    <View onLayout={event => setHeight(event.nativeEvent.layout.height)}>{children}</View>
  </KeyboardGestureArea>;
}
