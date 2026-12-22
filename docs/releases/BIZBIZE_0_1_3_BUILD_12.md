# BizBize Hasbihal · 0.1.3 (12) iOS sürüm dosyası

**21 Aralık güncellemesi:** iPhone ve iPad için 0.1.3, [Türkiye App Store’da yayında](https://apps.apple.com/tr/app/bizbize-hasbihal/id6843872472). Yayımlanan kaynak [`c155572`](https://github.com/sanlibrk/BizBize-Hasbihal-Mobil-Uygulama/tree/c1555729d67f2c82b35deb6876ac4ba17f8f355f); aşağıdaki `6f53045` önceki test adayıdır, mağazaya gönderilen kaynak değildir. Tek görünümlük fotoğraf bu mağaza sürümüne dahil değildir. Aşağıdaki tarihlenmiş kontrol sonuçları sonradan yayımlanan sürümün tüm cihaz ve hizmet kanıtları olarak okunmamalıdır.

**21 Aralık yayın kapsamı:** İki iPhone’da kullanıcı kabulü; normal fotoğraf, çıkartma, ilk 15 dakikada düzenleme/herkesten silme ve 5 dakikaya kadar ses kaydı. Medya türü etiketlerinin canlı kuyruk doğrulaması ile gerçek cihaz teslimi ayrı değerlendirilir. [Mac 0.1.3 (14) ayrı inceleme kaydı](BIZBIZE_0_1_3_MAC_BUILD_14.md).

## Tarihsel aday kesiti (19 Aralık 2026)

**Kanıt kesiti: 19 Aralık 2026.** Bu belge üç farklı durumu ayırır: mağazada son doğrulanan sürüm, imzalı cihaz test paketi ve daha geniş QA kaynak dalı. Bir ekranda seçeneğin görünmesi, iki gerçek cihazda çalışması ve App Store’da yayımlanması farklı kanıtlardır.

## 1. Sürüm, kaynak ve dağıtım

| Kesit | İzlenebilir kaynak | Sonuç |
|---|---|---|
| App Store | [BizBize Hasbihal · Türkiye](https://apps.apple.com/tr/app/bizbize-hasbihal/id6843872472?l=tr) | 0.1.2 son doğrulanan mağaza kesiti. Bu bağlantı Test IPA’sını vermez. |
| 0.1.3 (12), çekirdek | [Derlenen kaynak `6f53045`](https://github.com/sanlibrk/BizBize-Hasbihal-Mobil-Uygulama/tree/6f5304594be00c39feab3e60f02fd9b6af3d2b89) · [Yapılandırma](https://github.com/sanlibrk/BizBize-Hasbihal-Mobil-Uygulama/blob/6f5304594be00c39feab3e60f02fd9b6af3d2b89/eas.json) | `ios-store-core-1219`; iPhone ve iPad hedefli. Native arşiv üretildi; ayrı, imzalı iPhone test paketi hazırlandı ve paylaşıldı. 0.1.3 App Review ya da halka açık yayın olarak doğrulanmadı. |
| Daha geniş QA | [Kaynak `d0cbce1`](https://github.com/sanlibrk/BizBize-Hasbihal-Mobil-Uygulama/tree/d0cbce1e59019ad44b5a13dbf69a78f5734d5d27) | Geliştirme ve yerel doğrulama kapsamı. Bu dalın tüm özellikleri imzalı çekirdek pakette açık değildir. |
| Alternatif mimariler | [PostgreSQL vaka çalışması](../BACKEND_EDITION.md) · [Firebase arşiv incelemesi](../FIREBASE_EDITION.md) | iOS test paketinin hizmeti değildir. Flutter istemcisi de ayrı kaynak ve dağıtım hattıdır. |

[GitHub Actions 50465549352](https://github.com/sanlibrk/BizBize-Hasbihal-Mobil-Uygulama/actions/runs/50465549352) başarıyla tamamlandı. İş; iOS Release arşivini **imzasız** üretti, paket kimliği ve sürümü, iPhone/iPad ailelerini, izin açıklamalarını, APNs yetkisini ve ses varlıklarını arşivde kontrol etti. Ayrı imzalama adımı test IPA’sını üretti. Önceki 0.1.2 test paketinin telefona kurulduğuna ilişkin doğrulama, bu yeni paketin her akışının kabulü sayılmaz. Genelleştirilebilir, çift cihazlı bir kabul raporu henüz yoktur.

## 2. Ürün akışı ve kanıt tablosu

| Alan | Çekirdek aday / tasarlanan davranış | Sınır ve doğrulama |
|---|---|---|
| Açılış ve eşleşme | Hesap, oturum ve davet kodu; varsa aktif eşleşmeyi geri yükler. Rex/Teddy markalı açılış, bekleme ekranının yerini alır. | Eşleşmiş, eşleşmemiş, hatalı kod ve yavaş bağlantı yolları ayrı senaryolardır. Cihazda açılış süresine garanti verilmez. |
| Mesaj alanı ve klavye | Boş girişte mikrofon, metin varken gönder. Sistem klavyesiyle giriş alanı; aşağı sürükleyerek kapatma, ayrı tutamaç/şerit olmadan çıkartma paneli. | Açılıp hemen kapanma, yazının görünmesi, panel geçişi ve hareket akıcılığı iki cihaz ailesinde tekrar sınanmalı. CI derlemesi klavye etkileşimini kanıtlamaz. |
| Sohbet ve arama | Metin, yanıt, alıntıya dokunarak asıl mesaja gitme, sohbet içi arama. | Asıl mesaj eski, yüklenmemiş ya da silinmiş olabilir; alıntı atlaması için gerçek cihazda eski mesaj senaryosu ayrıca gerekir. |
| Teslim ve okundu | Yeni desteklenen mesajlarda tek tik sunucunun kabulü, gri çift tik alıcının teslim kaydı, mavi çift tik okundu kaydı. | Push teslimi gri tik değildir; paylaşım ayarı ve uyumlu istemci gerekir. İki hesapta gönderim, teslim ve okuma birbirinden ayrı denenmeli. |
| Profil ve durum | Sohbet/Konum’da eşleşilen kişinin profil adı ve fotoğrafı. Yerel takma ad yalnız gösterilen adı değiştirir ve diğer kişiye gönderilmez. Çevrimiçi, son görülme ve okundu paylaşımı ayarlara bağlıdır; yazıyor bildirimi taslak iletmez. | Rex/Teddy kişisel fotoğraf yoksa yedektir. Çevrimdışına geçiş anında görünmeyebilir; zaman aşımı ve izin kapalı durumları ayrıca denenmeli. |
| Fotoğraf ve kamera | Sohbette kamera/galeri, düzenleyici, açıklama; profil, Anılar ve kişisel çıkartma için aynı tasarım dili. Son fotoğrafların görünmesi fotoğraf iznine bağlıdır; kamera kapatma düğmesi sistem alanını gözetir. | Açıklama ve fotoğraf yüklemesi ayrı doğrulanır. Normal fotoğrafla tek görünümlük gönderim karıştırılmaz. |
| Sesli mesaj ve Anılar | Kayıt, durdurma, gönderim/kayıt öncesi dinleme, silme; sohbet ve tarihli Anılar ayrı akışlardır. | Mikrofon izni, iptal, kayıt sonrası gönderim, eş cihazda oynatma ve Anılar’dan yeniden dinleme fiziksel test ister. |
| Çıkartmalar | 333 yerleşik Rex/Teddy görseli, duygu/karakter filtresi, arama, son kullanılanlar ve kişisel çıkartma koleksiyonu. | Önceki testte gerçek cihazda izin hatası görüldü. Emülatör kural testi tek başına üretimde gönderim ve ikinci cihazda görünme kanıtı değildir. |
| Konum | İsteğe bağlı son ölçüm; haritada kullanıcı ve partner için ayrı odak; paylaşım açık değilse canlı takip yok. | Paylaşım kapatma, eski konum, erişilemeyen konum ve iki odak düğmesi ayrı kontrol edilir. |
| Görev ve Anılar | Partner görevi, iki onay gerektiren ortak görev, tamamlanmış görevi anıya bağlama, tarih/takvim, not, fotoğraf ve ses. | Ortak görev ve anı ayrı veri kayıtlarıdır; bir ekran görünmesi, iki hesap tarafında işlem tamamlandı anlamına gelmez. |
| Kişiselleştirme | 11 hazır arka plan veya yerel fotoğraf, açık/koyu/sistem, sekiz uygulama dili. | Arayüz, iOS izin açıklamaları, push metni ve mağaza çevirisi ayrı katmanlar; tüm metinlerin sekiz dilde eksiksiz olduğu iddia edilmez. |
| Bildirim sesi | Cihaz için sessiz, iPhone varsayılanı veya 13 özgün ton; listede dinle ve seç. | Uygulama içi dinleme, arka planda iOS bildiriminin seçilen sesle çalmasını kanıtlamaz. iOS ses izni, sessiz mod ve Odak geçerlidir. |
| Düz metin önizlemesi | Varsayılan kapalı; kullanıcı cihazda açarsa kısa düz metin uygun bildirim güzergâhında gönderilebilir. | Üretimde kapsam pilot çiftiyle sınırlı gözlendi. 19 Aralık’ta iPhone’a genel “Yeni mesajın var.” bildirimi ulaştı; ayar açık olmasına rağmen yeni düz metnin dışarıdan göründüğü doğrulanmadı. Cihaz ve iOS önizleme izni ayrı şartlardır. |
| Medya bildirim metni | Fotoğraf, sesli mesaj ve çıkartma için tür etiketi; medya, açıklama ve dosya bildirimde yok. | Yerel adayda 12 relay testi ve 2 emülatör test grubu geçti. Canlıya alınmadı ve imzalı 0.1.3 (12) kapsamına yazılmaz. |
| Mesaj işlemleri | QA’da “Benden sil” yalnız cihazı etkiler; kendi mesajında ilk 15 dakikada düzenleme ve herkesten silme; silinen yerde “Bu mesaj silindi”. | Uzak mesaj mutasyonları çekirdek bildirim/dağıtım profilinde **kapalı**. Cihaz içi yerel menü ile sunucu güncellemesini ayırın. |
| Tek görünümlük fotoğraf | QA’da 15 sn, 30 sn, 1 dk, 1 dk 30 sn veya 2 dk; gönderimden itibaren süre, tek açılış ve süresi dolan veriye erişimi kapatma. | Çekirdek profilde **kapalı**; ayrı korumalı hizmet, silme işinin canlı takibi ve cihaz kabulü tamamlanmadan mağaza vaadi değildir. Ekran görüntüsü tamamen engellenir diye garanti verilmez. |

## 3. iOS çalışma mimarisi

```mermaid
flowchart LR
    A["Expo / React Native · iPhone ve iPad"] --> B["Firebase Authentication · kimlik"]
    A --> C["Cloud Firestore · eşleşme ve çift verisi"]
    C --> D["Yetki kuralları · aktif eşleşme"]
    C --> E["Bildirim kuyruğu · izinli olay"]
    E --> F["Cloudflare aktarımı · izin ve kapsam denetimi"]
    F --> G["Expo Push / APNs · iOS teslimi"]
    H["Cihazda kalan tercihler"] --> A
```

- **Erişim:** Kimlik doğrulama ve aktif çift üyeliği ayrı kontrollerdir. Sunucunun bir isteği kabul etmesi, mesajın alıcıya ulaştığı veya okunduğu anlamına gelmez.
- **Bildirim:** İstemci kuyruğundaki olay, cihaz kaydı ve izinlerle birlikte değerlendirilir. Genel bildirim ile isteğe bağlı düz metin önizlemesi ayrıdır. Medya içeriği push içine taşınmaz. Mesajlar uçtan uca şifreli olarak sunulmaz.
- **Profil ve konum:** Ortak profil yalnız çift alanında; takma ad cihaz içi; konum son paylaşılan ölçümdür. Konum izni, profil veya mesaj önizleme tercihi anlamına gelmez.
- **Geliştirme sınırı:** Aynı istemci tasarımına rağmen Spark iOS, ana dalın Fastify/PostgreSQL veri kaynağına otomatik geçmez. Veriler backend’ler arasında otomatik taşınmaz.

### Kaynak haritası

| Sorumluluk | Kaynak yolu (çekirdek commit’te) |
|---|---|
| Ürün ekranları, sohbet giriş alanı ve mesaj menüsü | `src/screens/Home.tsx`, `src/app/` |
| Eşleşme ve Spark erişim sözleşmesi | `src/lib/sparkNotes.ts`, `firebase/` |
| Durum ve teslim mantığı | `src/lib/presencePolicy.ts`, `src/lib/receiptPolicy.ts` |
| Yerel bildirim tercihi ve kayıt | `src/lib/chatPushPreviewPreference.ts`, `src/lib/chatPushDevice.ts`, `services/chat-push/` |
| Profil görselleri ve harita odağı | `src/lib/profilePhoto.ts`, `src/lib/locationIdentity.ts`, `src/lib/locationFocus.ts` |
| Derleme, sözleşme ve fiziksel kabul | `app.config.js`, `eas.json`, `tests/`, `docs/app-store-0.1.3/` |

## 4. Kabul yöntemi ve teslim eşiği

1. **Kaynak denetimi:** İncelenen commit, yapı profili ve açılan/kapalı modüller not edilir. Diğer daldaki özellikler otomatik olarak bu pakete yazılmaz.
2. **Yerel test:** İş kuralı ve emülatör sonuçları, uygulama veya uzak servis davranışı iddiasına çevrilmez.
3. **Native arşiv ve imza:** Xcode arşivi, cihaz imzalı IPA, Apple yüklemesi ve inceleme ayrı aşamalardır.
4. **Fiziksel kabul:** İki sentetik test hesabıyla iPhone ve iPad’de eşleşme, gerçek mesaj teslimi, klavye/panel, kamera, fotoğraf, ses, çıkartma, profil, tikler, konum, görev ve Anılar denenir. Push için uygulama ön planda, arka planda ve kilitli/kilitsiz ayrı denenir. Sonuçta sadece senaryo, zaman ve geçti/kaldı kaydedilir; kişisel içerik, token, konum ve hesap bilgisi tutulmaz.
5. **Apple sunumu:** [Sekiz dilde mağaza taslağı ve 7+7 görsel planı](../app-store-0.1.3/release-gates.md) ayrı hazırlıktır. iPhone ve iPad görselleri gerçek ayrı ekranlardan, kişisel içerik kullanmadan hazırlanır. Son ekran seti ve Apple gönderimi bu kanıt kesitinde tamamlanmış sayılmaz. Görünürlük, gizlilik ve destek belgeleri gönderilecek profilin gerçek veri akışıyla eşleştirilir.

[Önceki Build 11 kaydı](BIZBIZE_0_1_2_BUILD_11.md) · [Yayın günlüğü](../SPARK_IOS_STATUS.md) · [Ders dosyaları](../README.md#mobil-uygulama-geliştirme-dersi)
