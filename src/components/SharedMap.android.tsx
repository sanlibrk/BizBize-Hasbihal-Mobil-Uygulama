import React,{useEffect,useMemo,useRef,useState} from 'react';
import {Image,Linking,PanResponder,Pressable,StyleSheet,Text,View} from 'react-native';
import {clusterMemories,locationState} from '../domain';
import {coordinateAt,viewportPosition,viewportTiles,worldPixel,tileEdge} from '../lib/androidMapProjection';
import {identifyLocation} from '../lib/locationIdentity';
import {usePairProfiles} from './PairProfileProvider';
import {TaskMascot} from './PairAvatar';
import {useTranslation} from '../i18n/provider';
import type {MapProps} from './SharedMap.types';
import type {Coordinate} from '../types';

/** Native Android OSM tile renderer: no paid Maps key, no web-wrapper or JS download.
 * Only visible tiles are requested (native image HTTP caching); marker content stays in RN.
 */
export default function SharedMap(props:MapProps) {
  const {memories,locations,members,userId,preview,onMemory,focus,pick,selected}=props;
  const {t}=useTranslation(), profiles=usePairProfiles();
  const visible=useMemo(()=>locations.filter(l=>l.sharing),[locations]);
  const initial=selected ?? memories[0] ?? visible[0] ?? {latitude:41.015,longitude:28.98};
  const [center,setCenter]=useState<Coordinate>(initial),[zoom,setZoom]=useState(12);
  const [size,setSize]=useState({width:0,height:0});
  const [shift,setShift]=useState({x:0,y:0});
  const fitted=useRef(false), zoomStart=useRef<number | undefined>(undefined), gestureStart=useRef<number | undefined>(undefined);
  const live=useRef({center,zoom,size,pick});
  useEffect(()=>{live.current={center,zoom,size,pick};},[center,zoom,size,pick]);
  useEffect(()=>{
    const points=[...memories,...visible];
    if(fitted.current||focus||pick||!points.length||!size.width)return;
    const frame=requestAnimationFrame(()=>{
    fitted.current=true;
    if(points.length===1){setCenter(points[0]);setZoom(14);return;}
    const first=worldPixel(points[0],0);
    const world=points.map(p=>worldPixel(p,0)).map(p=>({x:first.x+((p.x-first.x+384)%256)-128,y:p.y}));
    const x=world.map(p=>p.x),y=world.map(p=>p.y);
    const spanX=Math.max(...x)-Math.min(...x),spanY=Math.max(...y)-Math.min(...y);
    const targetZoom=Math.max(2,Math.min(14,Math.floor(Math.log2(Math.min((Math.max(100,size.width-100))/Math.max(spanX,.00001),(Math.max(100,size.height-150))/Math.max(spanY,.00001))))));
    setCenter(coordinateAt((Math.min(...x)+Math.max(...x))/2,(Math.min(...y)+Math.max(...y))/2,0));setZoom(targetZoom);
    });
    return ()=>cancelAnimationFrame(frame);
  },[memories,visible,size,focus,pick]);
  useEffect(()=>{if(focus){const frame=requestAnimationFrame(()=>{fitted.current=true;setCenter(focus);setZoom(15);});return ()=>cancelAnimationFrame(frame);}},[focus]);
  // PanResponder registers callbacks; refs are only dereferenced when a gesture happens.
  // eslint-disable-next-line react-hooks/refs, react-hooks/preserve-manual-memoization
  const responder=useMemo(()=>PanResponder.create({
    onStartShouldSetPanResponder:()=>false,
    onMoveShouldSetPanResponder:(_,g)=>g.numberActiveTouches>1||Math.abs(g.dx)+Math.abs(g.dy)>7,
    onPanResponderGrant:()=>{zoomStart.current=live.current.zoom;gestureStart.current=undefined;},
    onPanResponderMove:(event,g)=>{
      const [a,b]=event.nativeEvent.touches;
      if(a&&b){
        const distance=Math.hypot(a.pageX-b.pageX,a.pageY-b.pageY);
        if(!gestureStart.current)gestureStart.current=distance;
        if(gestureStart.current>0){
          const next=Math.max(2,Math.min(18,Math.round((zoomStart.current??live.current.zoom)+Math.log2(Math.max(.1,distance/gestureStart.current)))));
          setZoom(next);
        }
      }else if(gestureStart.current===undefined)setShift({x:g.dx,y:g.dy});
    },
    onPanResponderRelease:(_,g)=>{
      if(gestureStart.current===undefined){
        const {center,zoom}=live.current,c=worldPixel(center,zoom);
        setCenter(coordinateAt(c.x-g.dx,c.y-g.dy,zoom));
      }
      setShift({x:0,y:0});
    },
    onPanResponderTerminate:()=>setShift({x:0,y:0}),
  }),[]);
  const tiles=useMemo(()=>viewportTiles(center,zoom,size.width,size.height),[center,zoom,size]);
  const delta=Math.abs(coordinateAt(0,worldPixel(center,zoom).y-size.height/2,zoom).latitude-coordinateAt(0,worldPixel(center,zoom).y+size.height/2,zoom).latitude);
  const marker=(p:Coordinate)=>viewportPosition(p,center,zoom,size.width,size.height);
  const onMapPress=(x:number,y:number)=>{
    const c=worldPixel(center,zoom);pick?.(coordinateAt(c.x+x-size.width/2,c.y+y-size.height/2,zoom));
  };
  return <View style={s.root} testID="android-shared-map" onLayout={e=>{const {width,height}=e.nativeEvent.layout;setSize(old=>old.width===width&&old.height===height?old:{width,height});}}>
    <View {...responder.panHandlers} style={StyleSheet.absoluteFill} collapsable={false}>
      <View pointerEvents="none" style={[StyleSheet.absoluteFill,{transform:[{translateX:shift.x},{translateY:shift.y}]}]}>
        {tiles.map(tile=><Image key={tile.id} source={{uri:tile.url,headers:{'User-Agent':'BizBizeHasbihal-Android/0.1.3'}}} style={{position:'absolute',left:tile.x,top:tile.y,width:tileEdge+0.5,height:tileEdge+0.5}} fadeDuration={0}/>)}
      </View>
      <Pressable style={StyleSheet.absoluteFill} onPress={e=>onMapPress(e.nativeEvent.locationX,e.nativeEvent.locationY)} accessibilityLabel={t('Seçilen yer')} />
      <View pointerEvents="box-none" style={[StyleSheet.absoluteFill,{transform:[{translateX:shift.x},{translateY:shift.y}]}]}>
        {clusterMemories(memories,delta).map(cluster=>{
          const p=marker(cluster), close=delta<.035&&!!cluster.memories[0].photo_url;
          return <Pressable key={cluster.id} accessibilityRole="button" accessibilityLabel={cluster.memories.length>1?t('{0} anı, yakınlaştır',cluster.memories.length):cluster.memories[0].place}
            onPress={()=>cluster.memories.length>1?(setCenter(cluster),setZoom(z=>Math.min(18,z+2))):onMemory(cluster.memories[0])}
            style={[s.pin,{left:p.x-(close?27:15),top:p.y-(close?58:15),width:close?54:30,height:close?58:30}]}>
            {close?<Image source={{uri:cluster.memories[0].photo_url}} style={{width:48,height:52,borderRadius:8}}/>:<Text style={s.count}>{cluster.memories.length>1?cluster.memories.length:'♥'}</Text>}
          </Pressable>;
        })}
        {visible.map(location=>{
          const me=location.user_id===userId,p=marker(location);
          const {label,mascot,jpeg}=identifyLocation(location.user_id,location.couple_id,members,userId,profiles,t(me?'Sen':'Partnerin'),preview);
          return <View key={location.user_id} accessible accessibilityLabel={label} style={{position:'absolute',left:p.x-60,top:p.y-40,width:120,alignItems:'center',opacity:preview||locationState(location)==='stale'?.65:1}}>
            <View style={[s.person,{backgroundColor:jpeg||mascot?'#FFFCF7':me?'#527A72':'#BA7184'}]}>{jpeg?<Image source={{uri:jpeg}} style={{width:34,height:34,borderRadius:17}}/>:mascot?<TaskMascot mascot={mascot} size={32}/>:<Text style={s.count}>{me?t('S'):'P'}</Text>}</View>
            <Text numberOfLines={1} style={s.label}>{label}{preview?' '+t('· örnek'):''}</Text>
          </View>;
        })}
        {selected&&(()=>{const p=marker(selected);return <Text accessible accessibilityLabel={t('Seçilen yer')} style={{position:'absolute',left:p.x-14,top:p.y-35,fontSize:28}}>📍</Text>})()}
      </View>
    </View>
    <View style={s.zoom}>
      {[1,-1].map(step=><Pressable key={step} accessibilityRole="button" accessibilityLabel={step>0?'Zoom +':'Zoom −'} onPress={()=>setZoom(z=>Math.max(2,Math.min(18,z+step)))} style={s.zoomButton}><Text style={s.zoomText}>{step>0?'+':'−'}</Text></Pressable>)}
    </View>
    <Pressable accessibilityRole="link" onPress={()=>void Linking.openURL('https://www.openstreetmap.org/copyright')} style={s.attribution}><Text style={{fontSize:10,color:'#444'}}>© OpenStreetMap contributors</Text></Pressable>
  </View>;
}
const s=StyleSheet.create({
  root:{position:'absolute',top:0,left:0,right:0,bottom:0,backgroundColor:'#EDECE3',overflow:'hidden'},
  pin:{position:'absolute',borderRadius:15,backgroundColor:'#B25B70',borderWidth:3,borderColor:'#FFFCF7',alignItems:'center',justifyContent:'center'},
  count:{color:'#fff',fontWeight:'700',fontSize:12},
  person:{width:42,height:42,borderRadius:21,borderWidth:3,borderColor:'#fff',alignItems:'center',justifyContent:'center'},
  label:{maxWidth:120,fontSize:10,color:'#443D3B',backgroundColor:'#FFFCF7',paddingHorizontal:6,paddingVertical:2,borderRadius:6},
  zoom:{position:'absolute',right:12,top:100,borderRadius:9,backgroundColor:'#fff',overflow:'hidden'},
  zoomButton:{width:40,height:40,alignItems:'center',justifyContent:'center',borderBottomWidth:StyleSheet.hairlineWidth,borderColor:'#ddd'},
  zoomText:{color:'#443D3B',fontSize:23},attribution:{position:'absolute',bottom:4,right:4,backgroundColor:'#fffD',padding:3,borderRadius:3},
});
