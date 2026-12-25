import {useEffect,useState} from 'react';
import {Keyboard,StyleSheet,View} from 'react-native';
import {KeyboardProvider,useReanimatedKeyboardAnimation} from 'react-native-keyboard-controller';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import Animated,{useAnimatedStyle,useSharedValue} from 'react-native-reanimated';
import {androidKeyboardDock} from '../lib/androidKeyboardDock';
import type {ChatKeyboardFrameProps} from './ChatKeyboardFrame';

export const CHAT_COMPOSER_NATIVE_ID='bizbize-chat-composer';

/** Android edge-to-edge can leave adjustResize's React root full-height.
 * Follow actual native IME animation on the UI thread and subtract any
 * measured window resize so the inset is never counted twice. */
function Dock({children,navigation}:Pick<ChatKeyboardFrameProps,'children'|'navigation'>) {
  const {bottom}=useSafeAreaInsets();
  const [navHeight,setNavHeight]=useState(66);
  const fullFrame=useSharedValue(0),currentFrame=useSharedValue(0);
  const fallbackHeight=useSharedValue(0);
  const {height,progress}=useReanimatedKeyboardAnimation();
  useEffect(()=>{
    const show=Keyboard.addListener('keyboardDidShow',event=>{fallbackHeight.value=Math.max(0,event.endCoordinates.height);});
    const hide=Keyboard.addListener('keyboardDidHide',()=>{fallbackHeight.value=0;});
    return ()=>{show.remove();hide.remove();};
  },[fallbackHeight]);
  const dock=useAnimatedStyle(()=>({
    paddingBottom:androidKeyboardDock(-height.value,fallbackHeight.value,bottom,fullFrame.value,currentFrame.value,navHeight,progress.value).paddingBottom,
  }),[navHeight,bottom]);
  const nav=useAnimatedStyle(()=>{
    const p=androidKeyboardDock(-height.value,fallbackHeight.value,bottom,fullFrame.value,currentFrame.value,navHeight,progress.value).navigationProgress;
    return {opacity:1-p,transform:[{translateY:navHeight*p}]};
  },[navHeight,bottom]);
  return <View collapsable={false} testID="chat-keyboard-frame" style={styles.frame} onLayout={e=>{
      const h=e.nativeEvent.layout.height;
      currentFrame.set(h);
      fullFrame.set(previous=>Math.max(previous,h));
    }}>
    <Animated.View style={[styles.frame,dock]}>{children}</Animated.View>
    <Animated.View style={[styles.navigation,nav]} onLayout={e=>setNavHeight(e.nativeEvent.layout.height)}>{navigation}</Animated.View>
  </View>;
}

export function ChatKeyboardFrame({children,navigation,interactive}:ChatKeyboardFrameProps) {
  if(!interactive)return <View style={styles.frame}>{children}{navigation}</View>;
  return <KeyboardProvider preload={false} preserveEdgeToEdge><Dock navigation={navigation}>{children}</Dock></KeyboardProvider>;
}
const styles=StyleSheet.create({
  frame:{flex:1,overflow:'hidden'},
  navigation:{position:'absolute',left:0,right:0,bottom:0},
});
