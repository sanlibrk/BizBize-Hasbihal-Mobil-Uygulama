import { useEffect, useRef, useState } from 'react';
import { Alert, AppState, Image, Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { ArrowDownToLine, X } from 'lucide-react-native';
import { galleryPermission, gallerySupported, saveGalleryPhoto } from '../lib/photoGallery';
import type { PrivatePhotoRecord } from '../lib/privatePhoto';
import { useTranslation } from '../i18n/provider';

export function PhotoFullscreen({uri, photo, close}:{uri?:string; photo?:PrivatePhotoRecord; close:()=>void}) {
  const {t}=useTranslation();
  const [viewport, setViewport]=useState({width:0,height:0});
  const visible=useRef(true), saving=useRef(false);
  const [saveState,setSaveState]=useState<'idle'|'busy'|'saved'>('idle');
  useEffect(()=>{
    visible.current=true;
    return ()=>{visible.current=false;};
  },[]);
  function dismiss() { visible.current=false; close(); }
  async function save() {
    if (!photo || !uri || saving.current || saveState==='saved') return;
    saving.current=true; setSaveState('busy');
    try {
      const allowed=()=>visible.current && AppState.currentState!=='background';
      if (!await galleryPermission(true)) {
        if (visible.current) Alert.alert(t('Galeriye kaydetmek için Fotoğraflar izni gerekiyor.'));
        return;
      }
      const saved=await saveGalleryPhoto(photo,allowed);
      if (saved && visible.current) setSaveState('saved');
    } catch {
      if (visible.current) Alert.alert(t('Galeriye kaydedilemedi.'));
    } finally {
      saving.current=false;
      if (visible.current) setSaveState(prev=>prev==='saved' ? prev : 'idle');
    }
  }
  return <Modal animationType="fade" presentationStyle="fullScreen" onRequestClose={dismiss} supportedOrientations={['portrait','portrait-upside-down','landscape']}>
    <SafeAreaProvider><SafeAreaView accessibilityViewIsModal style={styles.surface}>
      <View style={styles.controls}>
        <View style={{flex:1}}/>
        {uri && photo && gallerySupported && <PhotoTool icon={ArrowDownToLine} label={t(saveState==='saved' ? 'Galeriye kaydedildi.' : 'Galeriye kaydet')}
          onPress={()=>void save()} id="photo-gallery-save" disabled={saveState!=='idle'} />}
        <PhotoTool icon={X} label={t('Kapat')} onPress={dismiss} id="photo-fullscreen-close" />
      </View>
      {uri ? <View style={{flex:1}} onLayout={event=>{
        const {width,height}=event.nativeEvent.layout;
        setViewport(prev=>prev.width===width && prev.height===height ? prev : {width,height});
      }}>
        {viewport.width>0 && viewport.height>0 && <ScrollView
          key={viewport.width + ':' + viewport.height} testID="photo-fullscreen-zoom"
          minimumZoomScale={1} maximumZoomScale={4} pinchGestureEnabled bouncesZoom={false}
          contentInsetAdjustmentBehavior="never"
          showsHorizontalScrollIndicator={false} showsVerticalScrollIndicator={false} style={{flex:1}}>
          <Image source={{uri}} resizeMode="contain" style={viewport} accessibilityLabel={t('Fotoğraf')} accessibilityIgnoresInvertColors />
        </ScrollView>}
      </View> : <Text style={styles.feedback}>{t('Fotoğraf açılamadı.')}</Text>}
      {saveState==='saved' && <Text accessibilityLiveRegion="polite" style={styles.feedback}>{t('Galeriye kaydedildi.')}</Text>}
    </SafeAreaView></SafeAreaProvider>
  </Modal>;
}
function PhotoTool({icon:Icon,label,onPress,id,disabled=false}:{
  icon:typeof X; label:string; onPress:()=>void; id:string; disabled?:boolean;
}) {
  return <Pressable testID={id} accessibilityRole="button" accessibilityLabel={label} disabled={disabled}
    accessibilityState={{disabled}} onPress={onPress} style={({pressed})=>[styles.tool,{opacity:disabled ? .45 : pressed ? .7 : 1}]}>
    <Icon size={24} color="#fff" />
  </Pressable>;
}
const styles=StyleSheet.create({
  surface:{flex:1,backgroundColor:'#0F0C10'},
  controls:{minHeight:50,paddingHorizontal:12,paddingVertical:4,gap:8,flexDirection:'row',alignItems:'center'},
  tool:{width:44,height:44,borderRadius:22,backgroundColor:'#332A32',justifyContent:'center',alignItems:'center'},
  feedback:{color:'#fff',textAlign:'center',padding:10},
});
