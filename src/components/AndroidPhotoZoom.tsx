import {useRef,useState} from 'react';
import {Animated,Image,View,type GestureResponderEvent} from 'react-native';
import {initialPhotoZoom,pinchPhotoZoom,type PhotoZoom} from '../lib/androidPhotoZoom';

type Size={width:number;height:number};
type Sample={count:number;x:number;y:number;distance:number};
function sample(e:GestureResponderEvent):Sample|null{
  const [a,b]=e.nativeEvent.touches;
  if(!a)return null;
  return b?{count:2,x:(a.pageX+b.pageX)/2,y:(a.pageY+b.pageY)/2,distance:Math.hypot(a.pageX-b.pageX,a.pageY-b.pageY)}:
    {count:1,x:a.pageX,y:a.pageY,distance:0};
}
/** Android ScrollView has no built-in iOS pinch zoom. Keep the same 1–4x
 * scale and bounded pan, with animated transforms rather than per-frame render state. */
export function AndroidPhotoZoom({uri,viewport,label}:{uri:string;viewport:Size;label:string}) {
  const [animated]=useState(()=>({scale:new Animated.Value(1),x:new Animated.Value(0),y:new Animated.Value(0)}));
  const current=useRef<PhotoZoom>(initialPhotoZoom);
  const base=useRef<{sample:Sample;zoom:PhotoZoom}|undefined>(undefined);
  const start=(event:GestureResponderEvent)=>{
    const next=sample(event);base.current=next?{sample:next,zoom:current.current}:undefined;
  };
  const move=(event:GestureResponderEvent)=>{
    const next=sample(event),old=base.current;
    if(!next)return;
    if(!old||next.count!==old.sample.count){base.current={sample:next,zoom:current.current};return;}
    const ratio=next.count===2&&old.sample.distance>0?next.distance/old.sample.distance:1;
    const value=pinchPhotoZoom(old.zoom,ratio,next.x-old.sample.x,next.y-old.sample.y,viewport);
    current.current=value;animated.scale.setValue(value.scale);animated.x.setValue(value.x);animated.y.setValue(value.y);
  };
  const release=()=>{base.current=undefined;};
  return <View testID="photo-fullscreen-zoom" style={{flex:1,overflow:'hidden'}} collapsable={false}
      onStartShouldSetResponder={()=>true} onMoveShouldSetResponder={()=>true}
      onResponderGrant={start} onResponderMove={move} onResponderRelease={release}
      onResponderTerminate={release} onResponderTerminationRequest={()=>false}>
    <Animated.View pointerEvents="none" style={{...viewport,transform:[{translateX:animated.x},{translateY:animated.y},{scale:animated.scale}]}}>
      <Image source={{uri}} resizeMode="contain" style={viewport} accessibilityLabel={label} accessibilityIgnoresInvertColors/>
    </Animated.View>
  </View>;
}
