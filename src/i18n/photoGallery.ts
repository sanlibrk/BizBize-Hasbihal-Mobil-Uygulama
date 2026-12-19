import type { Language } from './languages';

export const photoGalleryCopy: Record<Exclude<Language, 'tr'>, Readonly<Record<string,string>>> = {
  "en": {
    "Fotoğraflar": "Photos",
    "Otomatik kaydet": "Save automatically",
    "Galeriye kaydet": "Save to Photos",
    "Galeriye kaydedildi.": "Saved to Photos.",
    "Galeriye kaydedilemedi.": "Could not save to Photos.",
    "Galeriye kaydetmek için Fotoğraflar izni gerekiyor.": "Allow access to add photos before saving.",
    "Fotoğraflar ayarı değiştirilemedi. Galeri iznini kontrol et.": "Could not change the photo setting. Check the Photos permission.",
    "Uzaklaştır": "Zoom out",
    "Tek görünümlük fotoğraflar hiçbir zaman galeriye kaydedilmez.": "View-once photos are never saved to Photos.",
    "Açıksa, yeni gelen normal sohbet fotoğrafları uygulama eşitlendikçe bu cihazın galerisine kaydedilir. Kapalıysa görüntüleyicideki indir düğmesini kullanabilirsin.": "When on, new regular chat photos save to this device’s Photos as the app syncs. When off, use the download button in the viewer."
  },
  "de": {
    "Fotoğraflar": "Fotos",
    "Otomatik kaydet": "Automatisch speichern",
    "Galeriye kaydet": "In Fotos speichern",
    "Galeriye kaydedildi.": "In Fotos gespeichert.",
    "Galeriye kaydedilemedi.": "Speichern in Fotos nicht möglich.",
    "Galeriye kaydetmek için Fotoğraflar izni gerekiyor.": "Erlaube das Hinzufügen zu Fotos, um Bilder zu speichern.",
    "Fotoğraflar ayarı değiştirilemedi. Galeri iznini kontrol et.": "Fotoeinstellung konnte nicht geändert werden. Prüfe die Berechtigung für Fotos.",
    "Uzaklaştır": "Verkleinern",
    "Tek görünümlük fotoğraflar hiçbir zaman galeriye kaydedilmez.": "Fotos zur Einmalansicht werden nie in Fotos gespeichert.",
    "Açıksa, yeni gelen normal sohbet fotoğrafları uygulama eşitlendikçe bu cihazın galerisine kaydedilir. Kapalıysa görüntüleyicideki indir düğmesini kullanabilirsin.": "Wenn aktiv, werden neue normale Chatfotos bei der Synchronisierung in Fotos auf diesem Gerät gespeichert. Sonst kannst du sie in der Fotoansicht herunterladen."
  },
  "fr": {
    "Fotoğraflar": "Photos",
    "Otomatik kaydet": "Enregistrer automatiquement",
    "Galeriye kaydet": "Enregistrer dans Photos",
    "Galeriye kaydedildi.": "Enregistrée dans Photos.",
    "Galeriye kaydedilemedi.": "Impossible d’enregistrer dans Photos.",
    "Galeriye kaydetmek için Fotoğraflar izni gerekiyor.": "Autorise l’ajout dans Photos avant d’enregistrer.",
    "Fotoğraflar ayarı değiştirilemedi. Galeri iznini kontrol et.": "Impossible de modifier le réglage. Vérifie l’autorisation Photos.",
    "Uzaklaştır": "Réduire",
    "Tek görünümlük fotoğraflar hiçbir zaman galeriye kaydedilmez.": "Les photos à vue unique ne sont jamais enregistrées dans Photos.",
    "Açıksa, yeni gelen normal sohbet fotoğrafları uygulama eşitlendikçe bu cihazın galerisine kaydedilir. Kapalıysa görüntüleyicideki indir düğmesini kullanabilirsin.": "Si activé, les nouvelles photos ordinaires du chat sont enregistrées dans Photos lors de la synchronisation. Sinon, utilise le bouton de téléchargement dans la visionneuse."
  },
  "ru": {
    "Fotoğraflar": "Фотографии",
    "Otomatik kaydet": "Сохранять автоматически",
    "Galeriye kaydet": "Сохранить в «Фото»",
    "Galeriye kaydedildi.": "Сохранено в «Фото».",
    "Galeriye kaydedilemedi.": "Не удалось сохранить фото.",
    "Galeriye kaydetmek için Fotoğraflar izni gerekiyor.": "Разрешите добавление снимков, чтобы сохранить фото.",
    "Fotoğraflar ayarı değiştirilemedi. Galeri iznini kontrol et.": "Не удалось изменить настройку. Проверьте разрешение для «Фото».",
    "Uzaklaştır": "Уменьшить",
    "Tek görünümlük fotoğraflar hiçbir zaman galeriye kaydedilmez.": "Фото для однократного просмотра никогда не сохраняются в «Фото».",
    "Açıksa, yeni gelen normal sohbet fotoğrafları uygulama eşitlendikçe bu cihazın galerisine kaydedilir. Kapalıysa görüntüleyicideki indir düğmesini kullanabilirsin.": "Если включено, новые обычные фото из чата сохраняются в «Фото» на этом устройстве при синхронизации. Иначе используй кнопку загрузки при просмотре."
  },
  "ar": {
    "Fotoğraflar": "الصور",
    "Otomatik kaydet": "الحفظ تلقائيًا",
    "Galeriye kaydet": "حفظ في الصور",
    "Galeriye kaydedildi.": "تم الحفظ في الصور.",
    "Galeriye kaydedilemedi.": "تعذّر الحفظ في الصور.",
    "Galeriye kaydetmek için Fotoğraflar izni gerekiyor.": "اسمح بإضافة الصور قبل الحفظ.",
    "Fotoğraflar ayarı değiştirilemedi. Galeri iznini kontrol et.": "تعذّر تغيير الإعداد. تحقق من إذن الصور.",
    "Uzaklaştır": "تصغير",
    "Tek görünümlük fotoğraflar hiçbir zaman galeriye kaydedilmez.": "لا تُحفظ صور العرض مرة واحدة في الصور أبدًا.",
    "Açıksa, yeni gelen normal sohbet fotoğrafları uygulama eşitlendikçe bu cihazın galerisine kaydedilir. Kapalıysa görüntüleyicideki indir düğmesini kullanabilirsin.": "عند التفعيل، تُحفظ صور المحادثة العادية الجديدة في صور هذا الجهاز أثناء المزامنة. وعند الإيقاف، استخدم زر التنزيل في عارض الصور."
  },
  "it": {
    "Fotoğraflar": "Foto",
    "Otomatik kaydet": "Salva automaticamente",
    "Galeriye kaydet": "Salva in Foto",
    "Galeriye kaydedildi.": "Salvata in Foto.",
    "Galeriye kaydedilemedi.": "Impossibile salvare in Foto.",
    "Galeriye kaydetmek için Fotoğraflar izni gerekiyor.": "Consenti l’aggiunta di foto prima di salvare.",
    "Fotoğraflar ayarı değiştirilemedi. Galeri iznini kontrol et.": "Impossibile modificare l’impostazione. Controlla il permesso per Foto.",
    "Uzaklaştır": "Riduci",
    "Tek görünümlük fotoğraflar hiçbir zaman galeriye kaydedilmez.": "Le foto visualizzabili una sola volta non vengono mai salvate in Foto.",
    "Açıksa, yeni gelen normal sohbet fotoğrafları uygulama eşitlendikçe bu cihazın galerisine kaydedilir. Kapalıysa görüntüleyicideki indir düğmesini kullanabilirsin.": "Se attivo, le nuove foto normali della chat si salvano in Foto su questo dispositivo durante la sincronizzazione. Altrimenti usa il tasto di download nel visualizzatore."
  },
  "es": {
    "Fotoğraflar": "Fotos",
    "Otomatik kaydet": "Guardar automáticamente",
    "Galeriye kaydet": "Guardar en Fotos",
    "Galeriye kaydedildi.": "Guardada en Fotos.",
    "Galeriye kaydedilemedi.": "No se pudo guardar en Fotos.",
    "Galeriye kaydetmek için Fotoğraflar izni gerekiyor.": "Permite añadir fotos antes de guardar.",
    "Fotoğraflar ayarı değiştirilemedi. Galeri iznini kontrol et.": "No se pudo cambiar el ajuste. Comprueba el permiso de Fotos.",
    "Uzaklaştır": "Alejar",
    "Tek görünümlük fotoğraflar hiçbir zaman galeriye kaydedilmez.": "Las fotos de visualización única nunca se guardan en Fotos.",
    "Açıksa, yeni gelen normal sohbet fotoğrafları uygulama eşitlendikçe bu cihazın galerisine kaydedilir. Kapalıysa görüntüleyicideki indir düğmesini kullanabilirsin.": "Si está activado, las fotos normales nuevas del chat se guardan en Fotos de este dispositivo al sincronizar la app. Si no, usa el botón de descarga del visor."
  }
};
