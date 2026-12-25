import type { ReactNode } from 'react';
import { Platform, View, type ScrollViewProps, type ViewProps } from 'react-native';

export const formKeyboardScroll = {
  keyboardDismissMode: Platform.OS === 'ios' ? 'interactive' : Platform.OS === 'android' ? 'on-drag' : 'none',
  keyboardShouldPersistTaps: 'handled',
  automaticallyAdjustKeyboardInsets: Platform.OS === 'ios',
  alwaysBounceVertical: Platform.OS === 'ios' ? true : undefined,
} satisfies Partial<ScrollViewProps>;

export type FormKeyboardFrameProps = ViewProps & { children: ReactNode; bottomAlreadyReserved?: boolean };

export function FormKeyboardFrame({ bottomAlreadyReserved: _bottom, ...props }: FormKeyboardFrameProps) {
  void _bottom;
  return <View {...props} />;
}

export function FormKeyboardGesture({ children }: { children: ReactNode; inputID: string; offset?: number }) {
  return <>{children}</>;
}
