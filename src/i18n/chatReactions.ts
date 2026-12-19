import type { Language } from './languages';

const rows=[
  ['Daha fazla emoji','More emoji','Weitere Emojis','Plus d’emojis','Ещё эмодзи','المزيد من الرموز التعبيرية','Altre emoji','Más emojis'],
  ['Emoji tepkisi bırak','React with emoji','Mit Emoji reagieren','Réagir avec un emoji','Отреагировать эмодзи','التفاعل برمز تعبيري','Reagisci con emoji','Reaccionar con emoji'],
  ['Tepki kaydedilemedi.','Could not save the reaction.','Reaktion konnte nicht gespeichert werden.','Impossible d’enregistrer la réaction.','Не удалось сохранить реакцию.','تعذّر حفظ التفاعل.','Impossibile salvare la reazione.','No se pudo guardar la reacción.'],
] as const;
const locales=['en','de','fr','ru','ar','it','es'] as const;
export const chatReactionCopy=Object.fromEntries(locales.map((locale,index)=>[
  locale,Object.fromEntries(rows.map(row=>[row[0],row[index+1]])),
])) as Record<Exclude<Language,'tr'>,Readonly<Record<string,string>>>;
