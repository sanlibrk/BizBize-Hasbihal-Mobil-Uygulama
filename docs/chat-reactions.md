# Sohbette emoji tepkileri

Mesaja uzun basınca menünün üstünde hızlı emojiler görünür. **+** daha fazla
seçenek açar. Bir emojiye dokunmak kendi tepkini ekler/değiştirir; aynı emojiye
tekrar dokunmak onu kaldırır. İki kişi aynı emojiyi seçerse rozet bir adet emoji
ve toplamı gösterir. Normal metin, fotoğraf, çıkartma ve sesli mesajlar tepki
alabilir. Silinen mesajlar, tek görünümlük fotoğraflar ve görevler almaz.
Bildirim gönderilmez.

## Yayın kontrolü

- Kural değişikliği ayrı sunucu gerektirmez. Mevcut Spark Firestore kural setine
  tek alan için, yalnızca aktif ve engellenmemiş eşleşmelerde izin eklenir.
  Her kişi yalnız kendi emojisini değiştirebilir; eski uygulamalar yeni alanı
  yok sayabilir. Herkesten silinen mesajlarda tepki alanı da kaldırılır.
- İki sentetik kullanıcıyla hızlı bar, + paneli, ekle/değiştir/kaldır ve iki
  taraflı rozet senaryolarını cihazda doğrula. Diğer hesabın tepkisinin değişmediğini,
  uzun basmanın fotoğrafı açmadığını veya ses kaydını oynatmadığını kontrol et.
- Üretimde güncellenmiş Firestore kuralları doğrulanmadan
  `EXPO_PUBLIC_FIREBASE_CHAT_REACTIONS=1` ile mağaza paketi alınmaz.
  `BIZBIZE_CHAT_REACTION_RULES_ACKNOWLEDGED=1` yalnız doğrulama sonrasında kullanılır.
