import { useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { Plus, X } from 'lucide-react-native';
import { useColors } from './AppearanceProvider';
import { useTranslation } from '../i18n/provider';
import { CHAT_REACTIONS, QUICK_CHAT_REACTIONS, type ChatReaction } from '../lib/chatReactions';

export type ReactionPicker = {selected?:ChatReaction; pick:(emoji:ChatReaction)=>void};
export function ChatReactionBar({selected,pick}:ReactionPicker) {
  const C=useColors(), {t}=useTranslation();
  const [expanded,setExpanded]=useState(false);
  const cell=(emoji:ChatReaction)=><Pressable
    key={emoji} onPress={()=>pick(emoji)} accessibilityRole="button" accessibilityState={{selected:emoji===selected}}
    accessibilityLabel={emoji} testID={'chat-reaction-emoji-'+CHAT_REACTIONS.indexOf(emoji)}
    style={{width:40,height:44,borderRadius:22,alignItems:'center',justifyContent:'center',backgroundColor:emoji===selected ? C.pale : 'transparent'}}>
    <Text style={{fontSize:25}}>{emoji}</Text>
  </Pressable>;
  return <View style={{width:'100%',maxWidth:400,gap:6}}>
    <View testID="chat-reaction-bar" style={{flexDirection:'row',borderRadius:26,backgroundColor:C.white,padding:4,borderColor:C.line,borderWidth:1}}>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} keyboardShouldPersistTaps="handled" style={{flexShrink:1,minWidth:0}}
        contentContainerStyle={{flexGrow:1,justifyContent:'center',alignItems:'center'}}>
        {QUICK_CHAT_REACTIONS.map(cell)}
      </ScrollView>
      <Pressable testID="chat-reaction-more" accessibilityRole="button" accessibilityState={{expanded}}
        accessibilityLabel={t(expanded?'Kapat':'Daha fazla emoji')} onPress={()=>setExpanded(value=>!value)}
        style={{width:44,height:44,borderRadius:22,justifyContent:'center',alignItems:'center',backgroundColor:C.pale}}>
        {expanded ? <X size={21} color={C.pink}/> : <Plus size={21} color={C.pink}/>}
      </Pressable>
    </View>
    {expanded && <View testID="chat-reaction-grid" style={{flexDirection:'row',flexWrap:'wrap',justifyContent:'center',padding:8,
      backgroundColor:C.white,borderColor:C.line,borderWidth:1,borderRadius:19}}>
      {CHAT_REACTIONS.slice(QUICK_CHAT_REACTIONS.length).map(cell)}
    </View>}
  </View>;
}
