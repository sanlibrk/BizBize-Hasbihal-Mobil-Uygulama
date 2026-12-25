import {useEffect,useState} from 'react';
import {Keyboard,View} from 'react-native';
import type {ChatKeyboardFrameProps} from './ChatKeyboardFrame';

export const CHAT_COMPOSER_NATIVE_ID='bizbize-chat-composer';

/** Android uses Activity adjustResize, so a keyboard inset here would be counted
 * twice. Keep the same chat and navigation hierarchy; temporarily hide navigation
 * while the actual IME occupies the bottom of the screen. */
export function ChatKeyboardFrame({children,navigation,interactive}:ChatKeyboardFrameProps) {
  const [keyboardVisible,setKeyboardVisible]=useState(()=>Keyboard.isVisible());
  useEffect(()=>{
    const show=Keyboard.addListener('keyboardDidShow',()=>setKeyboardVisible(true));
    const hide=Keyboard.addListener('keyboardDidHide',()=>setKeyboardVisible(false));
    return ()=>{show.remove();hide.remove();};
  },[]);
  return <View collapsable={false} testID="chat-keyboard-frame" style={{flex:1}}>
    {children}
    {(!interactive||!keyboardVisible)&&navigation}
  </View>;
}
