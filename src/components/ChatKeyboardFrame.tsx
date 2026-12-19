import type { ReactNode } from 'react';
import { View } from 'react-native';

export type ChatKeyboardFrameProps = {
  children: ReactNode;
  navigation: ReactNode;
  interactive: boolean;
};
export const CHAT_COMPOSER_NATIVE_ID = 'bizbize-chat-composer';
export function ChatKeyboardFrame({ children, navigation }: ChatKeyboardFrameProps) {
  return <View style={{ flex: 1 }}>{children}{navigation}</View>;
}
export function ChatKeyboardGesture({ children }: { children: ReactNode; composerHeight: number }) {
  return <View style={{ flex: 1 }}>{children}</View>;
}
