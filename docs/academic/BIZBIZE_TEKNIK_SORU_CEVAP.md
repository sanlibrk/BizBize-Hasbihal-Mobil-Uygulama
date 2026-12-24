# BizBize Hasbihal — teknik soru ve cevaplar

**109 soru · 24 Aralık 2026 · akademik çalışma rehberi**

iOS/iPadOS 0.1.3 (12) kaynak c155572; ayrı PostgreSQL main edisyonu, Mac Build 14 inceleme kaydı.

Kılavuz, gerçek kaynak kodu, uygulama mimarisi, kullanım akışı, doğrulama ve Apple yayın süreci üzerine sözlü teknik değerlendirme için hazırlanmıştır. Ortak mühendislik soruları iki uygulamanın tasarım kararlarını karşılaştırabilir. Kimlik, özel test verisi, kişisel içerik ve erişim bilgisi içermez.

[PDF biçimini aç](BizBize_Teknik_Soru_Cevap.pdf)


## 1. BizBize Hasbihal — ürün ve mimari

### 001. Projeni bir dakikada nasıl tanıtırsın?

BizBize, davetle eşleşen iki kişinin özel ortak alanında metin, fotoğraf, ses, çıkartma, görev, Anılar ve isteğe bağlı konum paylaşabildiği bir mobil uygulamadır. Amaç genel bir sosyal ağ kurmak değil, yalnızca eşleşmiş iki kullanıcının güvenli sınırlar içinde iletişim kurmasını sağlamaktır. iOS/iPadOS 0.1.3 (12) için React Native/Expo, TypeScript, Firebase Authentication ve Firestore Spark kullanıldı. Ana daldaki Fastify/PostgreSQL mimarisi ise ayrı bir mühendislik vaka çalışmasıdır.

### 002. Bu projeye neden ihtiyaç var? Kullanıcı kitlesi kim?

Sohbet, görev, takvimli anı ve konum farklı uygulamalarda dağılabiliyor. BizBize bunları tek ikili çalışma alanında topluyor. Davet, ortak üyelik, rıza, silme ve gizlilik mekanizmaları ürünün merkezinde; herkese açık profil veya akış tasarlamadım.

### 003. Hangi diller, framework'ler ve çalışma ortamları kullanıldı?

Yayımlanan iOS istemcisinin kaynağı TypeScript/React, React Native ve Expo SDK 58 ekosistemidir; Expo Router ekran yönlendirmesini sağlar. Firebase JS SDK kimlik ve veritabanı için kullanılır. Native harita ve izinli medya modülleri iOS'a entegredir; web için Leaflet uyarlaması vardır. Android Flutter edisyonu ve PostgreSQL backend ayrı geliştirme kaynaklarıdır.

### 004. React Native neden tercih edildi, SwiftUI veya Flutter yerine?

Ortak ürün bileşenlerini React/TypeScript ile ifade ederek web önizlemesi ve mobil geliştirmede yeniden kullanım sağladım. Expo, izinler, görüntü ve ses gibi native modüllerle derleme sürecini kolaylaştırıyor. Buna karşılık platforma özgü izin, klavye, push ve Mac Catalyst ayrıntıları ortadan kalkmaz. Native SwiftUI veya Flutter farklı araç zincirleri ve bakım trade-off'ları getirir.

### 005. Expo nedir, Expo Router ne yapar?

Expo, React Native uygulamalarının paketlenmesi, geliştirme sunucusu ve desteklenen native API'leri için araç takımıdır. Expo Router dosya tabanlı rota düzeni sağlar; src/app içindeki layout, auth, index, settings, memory gibi dosyalar gezinme akışına bağlanır. Expo Go, geliştirme istemcisi ve mağaza IPA'sı aynı şey değildir; özel native modüller gerçek native derleme gerektirebilir.

### 006. TypeScript neden kullanıldı?

Mesaj, üyelik, konum, günlük anı ve paylaşım durumları gibi veri sözleşmelerini tiplerle ifade ederek geliştirme sırasında hataları yakalar. Örneğin src/types.ts içindeki Message ve SharedData, ekranların beklediği veri biçimini açıklar. TypeScript derleme zamanında çalışır; istemciden gelen veri güvenilir sayılmaz, Firestore Rules veya API'de çalışma zamanı doğrulaması ayrıca gerekir.

### 007. Uygulamanın klasör düzeni nasıl?

src/app rota ve gezinti; src/screens/Home.tsx ve diğer ekranlar kullanıcı etkileşimi; src/components ortak görsel bileşenler; src/store.tsx ortak durum/oturum; src/lib/firebase.ts Firebase başlangıcı; src/lib/sparkNotes.ts alan işlemleri ve dinleyiciler; src/lib altındaki policy yardımcıları saf karar kurallarıdır. firebase/firestore.spark.rules sunucu tarafındaki yetki; services/chat-push bildirim aktarımı; tests otomatik kontroller; app.config.js ve eas.json derleme ayarları; docs yayın/test kanıtlarını içerir.

### 008. Bir mesaj yazılıp gönderilene kadar hangi katmanlardan geçiyor?

Home ekranı metni alır, arayüz durumunu ve uygun işlemi store üzerinden API yardımcılarına iletir. Spark'ta sparkCall('sendMessage', ...) aktif çifti ve mesaj içeriğini doğrulayıp ortak mesaj belgesine yazar; güvenlik kuralları yazarın kimliğini ve şemayı tekrar denetler. Firestore snapshot dinleyicisi alıcı ekrana değişikliği yansıtır. Push bildirimi ayrı kanaldır; mesaj kaydından bağımsız olarak geç veya başarısız olabilir.

### 009. Frontend, backend, API ve veritabanı farkı nedir?

Frontend kullanıcıya görünen ekranları ve yerel etkileşimi yönetir. Backend yetkilendirme, alan kuralları ve verinin güvenilir kaydından sorumludur. API, bu katmanların konuştuğu sözleşmedir; Firebase SDK bir yönetilen API, Fastify ise kendi HTTP API'mizin örneğidir. Veritabanı kalıcı veriyi tutar; yalnız veri saklamak tek başına kimlik veya iş kuralı güvenliği sağlamaz.

### 010. Firebase Spark ile PostgreSQL aynı anda mı kullanılıyor?

Hayır. Mağazadaki iOS 0.1.3 (12) Firebase Authentication + Firestore Spark kullanır. main dalı ayrı Fastify/PostgreSQL edisyonudur; archive/firebase tarihsel, ios/firebase-spark-notes ise iOS geliştirme hattıdır. Hesaplar ve veriler otomatik taşınmaz. Sunum ve gösterimde hangi dalı kullandığımı açıkça söylerim.

### 011. Firebase SDK ve Firebase Auth arasındaki fark?

SDK, yönetilen servislere istemci tarafından erişim sağlayan kütüphanedir. Auth kayıt, giriş, e-posta doğrulaması ve kimlik belirteci gibi işlemleri yönetir; Firestore veriyi saklar ve güvenlik kurallarıyla erişime karar verir. Auth ile giriş yapmak başka bir çiftin verisine erişim hakkı vermez.

### 012. Firestore nedir? SQL'den farkı nedir?

Firestore koleksiyon ve belge modeline dayanır, belgeler alanlar ve iç koleksiyonlarla örgütlenir. PostgreSQL tablo, satır, sütun, foreign key ve ilişkisel sorgular kullanır. Firestore gerçek zamanlı dinleyiciler ve yönetilen altyapı sağlar; ilişki bütünlüğünü doğru belge yapısı, transaction ve Rules ile sağlamak gerekir. SQL'de ilişkisel kısıtlar ve SQL sorguları daha zengin, operasyon yükü ise daha fazladır.

### 013. Spark planı neden seçildi; ücretsiz olması sonsuz kapasite demek mi?

Öğrenci projesinde başlangıç maliyetini düşük tutmak ve küçük ölçekli canlı iki kişilik deneyimi sağlamak istedim. Ücretsiz kota sınırsız kapasite veya tüm Firebase özellikleri demek değildir. Spark profilinde Storage ve Cloud Functions kullanılmıyor; Auth ve Firestore tercih edildi. Kota, belge boyutu, dinleyici okuma sayısı, push hizmeti ve kullanıcı sayısı büyüdükçe maliyet/kapasite yeniden değerlendirilmelidir.

### 014. Neden uygulamada preview, emulator ve cloud modları var?

firebase.ts yapılandırma yoksa preview, yerel emülatör bayrağı açıksa emulator, geçerli proje yapılandırması varsa cloud seçer. Preview sentetik veriyle öğretim/demo sağlar; gerçek Firebase kullanıcılarına bağlandığı anlamına gelmez. Emulator güvenlik kurallarını yabancı hesap ve hatalı isteklerle güvenli test eder. Cloud gerçek hizmettir.

### 015. React state ve Context burada ne işe yarıyor?

Yerel state yazı alanı, panel, modal ve geçici görünümü yönetir. Ortak sağlayıcı (store.tsx) oturum, çift ve paylaşılmış veri durumu gibi ekranlar arası bilgiyi bir arada tutar. Ekranların doğrudan her seferinde bağlantı kurması yerine ortak veri akışına abone olması bakım ve tutarlılığı kolaylaştırır. Bu yaklaşım tek başına tüm yarış durumlarını ortadan kaldırmaz.

### 016. Promise, async/await ve yarış durumu nedir?

Ağ ve dosya işlemleri eşzamansızdır; async/await bekleme adımlarını okunabilir kılar. Bir hesap değişirken eski snapshot callback'i gelirse yarış durumu oluşabilir. watchSparkShared içindeki generation ve scope denetimleri ile eski aboneliklerin durdurulması yanlış çifte ait güncellemenin ekrana dönmesini önlemeye çalışır.

### 017. GitHub ana dalı ile mağazadaki sürüm neden aynı değil?

Ana dalın ayrı backend edisyonu ve belgeleri vardır. Mağazada sınanan Build 12 kaynak revizyonu c155572'dir; bu revizyonu kaynak bağlantısıyla ayırt ettim. Bir branch adı ileride hareket edebilir; commit SHA belirli içeriği sabitler. Kaynak kodu, imzalı IPA, inceleme ve yayımlanma ayrı kanıtlardır.


## 2. BizBize — hesap, eşleşme ve güvenlik

### 018. Kimlik doğrulama ile yetkilendirme nasıl ayrılır?

Kimlik doğrulama kullanıcının kim olduğunu belirler (Firebase Auth ve doğrulanmış e-posta). Yetkilendirme o kimliğin hangi çifte, mesaja ve alana erişebileceğini belirler. Firestore Rules, request.auth.uid, doğrulanmış e-posta, üyelik ve aktif eşleşmeyi kontrol eder. UI'da düğme gizlemek güvenlik değildir.

### 019. Davet kodu nasıl üretiliyor?

sparkNotes.ts içinde kriptografik rastgele 6 bayt alınarak büyük harfli 12 haneli hex kod üretilir (48 bit rastgelelik). Davet pending durumunda ve yaklaşık 24 saatlik süreyle oluşturulur. Üye bağlantısı ve davet belgesi batch ile birlikte yazılır; kurallar kod biçimi, üyelik ve durum sınırlarını kontrol eder. Kod şifre veya tek başına erişim anahtarı değildir.

### 020. İki kişi aynı anda aynı daveti kullanırsa ne olur?

joinPair, Firestore runTransaction içinde önce profil ve daveti okur, pending durumunu, süreyi ve üyeliği kontrol eder, sonra active durumuna ve iki üyeli listeye geçirir. Çakışan yazıda transaction yeniden denenebilir; yalnız bir geçerli eşleşme gerçekleşmelidir. getAfter ve üyelik kuralları belge bağlantılarının tutarlılığını destekler.

### 021. Transaction ile writeBatch arasındaki fark nedir?

Batch, hazırlanan birden çok yazıyı atomik gruplar; başka bir belgenin güncel değerini okuyup ona göre karar vermek için uygun değildir. Transaction okumaya dayalı güncelleme yapar ve eşzamanlı değişimde yeniden deneyebilir. Davete katılmada transaction; davet oluşturma veya konum iznini kapatıp ilgili kaydı silmede batch tercih edilir.

### 022. Firestore veri modeli hangi koleksiyonlara dayanıyor?

sparkUsers kullanıcı-çift bağlantısını; sparkPairs çiftin üye listesi ve durumunu içerir. Aktif çift altındaki messages, notes, locations, consents, presence, typing ve receipts ortak alanı bölümlere ayırır. sparkPushDevices cihaz bildirim kaydıdır; engelleme ve rapor kayıtları ayrı sınırlarla korunur. İş alanları src/types.ts ve sparkNotes.ts'de izlenebilir.

### 023. Bir kullanıcı başka çiftin ID'sini bilirse verilerini okuyabilir mi?

Kurallar kimlik ile çift üyeliğini doğrular. Örneğin member(pid) doğrulanmış kullanıcının pair belgesindeki üyeler arasında olmasına, paired(pid) ayrıca status değerinin active olmasına bakar. Bilinen belge yolu veya istemciye yazılan ID tek başına yetki vermez. Emulator'da üye olmayan üçüncü hesabın erişim denemeleri test edilir.

### 024. Neden güvenlik kurallarında alan doğrulaması var?

İstemci modifiye edilse bile geçersiz tür, yanlış yazar, aşırı boyut, sahte paylaşım veya izinsiz mutasyon reddedilmelidir. Kurallar belge şeması, alanların değişimi, sahiplik ve zaman sınırlarını denetler. İstemci tarafındaki validasyon hızlı kullanıcı geribildirimi içindir; güvenlik kontrolünün yerini tutmaz.

### 025. Güvenlik kuralları filtre gibi çalışır mı?

Hayır. Firestore sorgusunun tüm olası sonuçları kurallara uygun olmalıdır; izin dışı satırları sessizce filtreleyip kalanları döndürme varsayımı yapılmaz. Bu nedenle sorgular doğru çift yoluna ve uygun kapsamla kurulur, yetkisiz geniş sorgular reddedilir.

### 026. Oturum telefonda nasıl korunuyor?

firebase.ts native Auth persistence için Expo SecureStore'a dayanan bir adaptör kullanır. Firebase anahtarları uygun karakterlere dönüştürülür, büyük oturum değeri parçalara ayrılır ve cihazla sınırlandırılan erişim seçeneğiyle saklanır. Web'de Firebase browserLocalPersistence kullanılır; bu, iOS Keychain ile aynı güvenlik özelliğine sahip değildir.

### 027. API anahtarı ve sunucu gizli anahtarı aynı şey mi?

Firebase istemci konfigürasyonu, projeyi ve API erişimini tanımlar; her kullanıcıya yetki veren bir yönetici sırrı değildir. Asıl erişim Auth token ve Rules ile sağlanır. Admin hizmet hesabı, özel imzalama anahtarı, APNs anahtarı ve SMTP parolası hiçbir zaman public GitHub'a veya istemci paketine konmamalıdır.

### 028. Mesajlar uçtan uca şifreli mi?

Hayır, bu sürüm için uçtan uca şifreleme iddiası yoktur. TLS ile taşıma güvenliği, kimlik ve üyelik kuralları servis erişimini sınırlar; servis tarafında içeriğin erişilebilir olması uçtan uca şifrelemenin sağladığı farklı bir gizlilik modelidir. E2EE için cihaz anahtarı yönetimi, eş kimliği doğrulaması, anahtar yenileme ve medya şifreleme gibi ek tasarım gerekir.

### 029. İnternet kesilirse ne olur?

Ekran son alınmış durumla çalışabilir fakat sunucuya ulaşılmadan yeni eşleşme veya gerçek teslim garantisi verilemez. watchSparkShared bağlantı durumunu bildirir; cache ve sunucu onayı metadata ile ayrılır. Kullanıcı arayüzünde bekleyen/başarısız işlemleri göstermek gerekir; çevrimdışı gösterim sunucu verisinin güncel olduğunu kanıtlamaz.

### 030. Eşleşme sonlandırıldığında güvenlik nasıl korunuyor?

closePair, pair durumunu closed yapar; konum ve rıza kayıtlarını kaldırır; engelleme istenirse ayrı blok kaydı oluşturur. Aktif üyeliğe bağlı okuma/yazma kuralları bundan sonra ortak alana normal erişimi keser. İstemcide eski dinleyiciler durdurulur, kapsam değiştiğinde state temizlenir. Eski verinin tüm cihazlardan fiziksel olarak silindiği iddia edilmez.

### 031. Hesap silme sadece uygulamadan çıkış yapmak mı?

Hayır. sparkCall('deleteAccount') yakın zamanda doğrulanmış oturum ister; çift önce kapatılır, kullanıcıya ait kayıtlar belirli gruplar halinde temizlenir, push kaydı ve profil kaldırılır, Auth hesabı silinir. Çıkış ise yalnız oturumu sonlandırır. Silme çok aşamalıdır; kısmi hata ve yeniden deneme ayrıca dikkate alınmalıdır.

### 032. Engelleme ve raporlama neden var?

İki kişilik bir uygulamada da istenmeyen iletişim olabilir. Kullanıcı eşleşmeyi sonlandırabilmeli, engelleyebilmeli ve somut bir içeriği raporlayabilmelidir. Raporlama yetkisinin belge sahibi ve çift kapsamına bağlanması gereklidir; rapor butonu otomatik içerik denetimi veya insan incelemesinin tamamlandığını kanıtlamaz.


## 3. BizBize — mesajlaşma, medya, konum, performans

### 033. onSnapshot nedir? Neden her saniye veri sorgulamıyoruz?

onSnapshot, Firestore'daki belge veya sorgu değişikliklerini dinlemeye yarar. Spark sürümünde eşleşme doğrulandıktan sonra mesaj ve konum dinleyicileri açılır; abonelik kapatıldığında callback'ler kesilir. Gereksiz polling'i azaltabilir ama her okuma/değişim kotaya tabidir; yeniden bağlantı ve dinleyici sayısı önemlidir.

### 034. Mesajları nasıl sınırlandırıyorsunuz?

loadSparkShared ve watchSparkShared mesajları created_at alanına göre azalan sırada en son 120 belgeyle çeker, sonra görünüm için ters çevirir. Anı dinleyicisi 200 kayıtla sınırlıdır. Bu okuma ve görünüm maliyetlerini sınırlayan bir karardır; sonsuz geçmişin eksiksiz yüklendiği anlamına gelmez. Eski yanıt hedefi için ayrı, sınırlandırılmış pencere okunabilir.

### 035. Tek, çift gri ve çift mavi tik tam olarak neyi gösterir?

Teslim özelliği etkin ve uygun mesajda tek gri tik: sunucu kabulü; çift gri tik: alıcı istemcisinin sunucu tarafından doğrulanmış yeni mesajı teslim aldığını bildirmesi; çift mavi tik: okundu makbuzu. Push gelmesi ikinci tik değildir. deliveryPolicy.ts ve receiptPolicy.ts ayrı kararlar verir; bu davranışın desteklenen metin mesajlarında geçerli olduğunu belirtirim.

### 036. Partner bildirimi aldıysa neden hâlâ tek tik olabilir?

Push bir işletim sistemi bildirimi olup alıcı uygulamanın mesajı gerçekten işlediğini kanıtlamaz. Uygulama kapalı veya bağlantı kesilmiş olabilir. Teslim makbuzunun yeniden denenmesi ve çevrimdışı durumlar sonraki sürümde ayrıca doğrulanmalıdır; sunucu kabulü, cihaz teslimi ve okundu durumları birbirinden ayrılır.

### 037. Okundu makbuzunu nasıl belirliyorsunuz?

receiptPolicy.ts görünen incoming metin satırlarını viewport ve satır ölçüleri üzerinden seçer; satırın üst kenarı ile kısa balonun önemli kısmı görünmelidir. Kodda 650 ms dwell, 2.500 ms throttle ve 120 kayıtlık geçmiş sınırı bulunur. Gizlilik tercihleri ve uygun mesaj biçimi ayrı kurallarla değerlendirilir. Bu, insanın gerçekten içeriği anlayıp okumaya başladığını ispatlamaz.

### 038. Çevrimiçi durumu ve son görülme nasıl hesaplanır?

Ön plandaki istemci belirli aralıklarla heartbeat yazar (120 saniye, 165 saniye geçerlilik penceresi). Son sinyal artık geçerli değilse ve kullanıcı izin verdiyse son görülme gösterilir. Uygulama kapanınca her zaman anlık offline olmaz; bir kullanıcının başka cihazı hâlâ çalışabilir. Online ve last seen tercihleri ayrı.

### 039. Yazıyor göstergesi mesaj taslağını karşıya gönderir mi?

Hayır. presencePolicy.ts yalnız zaman damgasına dayanan kısa bir typing sinyali değerlendirir; 7 saniye geçerlilik, 5 saniye gönderim ve 2 saniye boşta kalma kuralı vardır. Taslak metin gönderilmez. Eski sinyal zaman aşımıyla kaybolur; ağ gecikmesi gerçek anlık durum garantisini engeller.

### 040. Alıntıya dokunduğunda eski mesaja nasıl gider?

Yanıt, hedef mesaj kimliği ve sunum için uygun bir alıntı referansı taşır. chatReply.ts kimlik ve gesture mantığı, sparkReplyWindow.ts ve loadSparkReplyWindow sınırlı eski pencere okumalarıyla hedefi bulmaya çalışır. Hedef silinmiş veya erişilemezse bunu açıkça yönetmek gerekir; alıntı başka çifte erişim hakkı oluşturmaz.

### 041. Mesaj düzenleme ve silmenin güvenlik kuralı nedir?

Kullanıcı kendi uygun mesajını ilk 15 dakika içinde düzenleyebilir veya herkesten silebilir; istemci bu süreyi kontrol eder, Rules de yazar ve zaman sınırını doğrular. Herkesten silme tombstone yaklaşımıyla 'Bu mesaj silindi' kaydı bırakır. Benden silme yerel gizleme tercihidir. Başkasının mesajını değiştirme yetkisi vermez.

### 042. Emoji tepkileri neden mesaj metninden ayrı veri olarak düşünülür?

Tepki, mesajın orijinal içeriğini düzenlemeden kullanıcıların tepkisini saklayan ek durumdur. chatReactions.ts ve Firestore kuralları tepkilerin geçerli üyeler tarafından değiştirilmesini kontrol eder. Bir tepki gönderme işlemi ile mesajı yeniden yazma yetkisi karıştırılmamalıdır.

### 043. Fotoğrafı hangi boyutta ve formatta tutuyorsunuz?

privatePhoto.ts sürümde JPEG için 120.000 bayt ve 1.024 piksel maksimum kenar kontrolü içerir. Görsel küçültülür, boyut ve format doğrulanır; Spark'ta Firestore Bytes alanında saklanır, medya verisi base64 metin olarak elle bir URL'ye açılmaz. Görüntü kalitesi ile depolama/okuma maliyeti arasında ödünleşim vardır.

### 044. Neden fotoğrafı Firestore'da tutmak ideal değil?

Küçük Spark pilotunda ayrı ücretli Storage servisinden kaçınmak için seçildi; ancak Firestore belge boyutu sınırlı ve aynı belgeden medya alanıyla birlikte okuma maliyeti artabilir. Büyük medya, yüksek kullanıcı sayısı ve önizleme/indirme ölçeğinde nesne depolama, yetkili URL ve küçük önizleme daha uygun olabilir. Mevcut çözüm küçük kullanım için sınırlıdır.

### 045. Ses kaydının 5 dakika sınırını nasıl sağladınız?

voiceNote.ts uzatılmış profilde AAC tek kanal 20 kbps, 300 saniye ve 820.000 bayt sınırı tanımlar. 20.000 bit/s × 300 / 8 = yaklaşık 750.000 bayt; kalan bütçe kapsayıcı ve metadata içindir. İstemci uzunluk, biçim ve byte sınırını kontrol eder, ilgili Firestore kuralları da geçersiz değerleri reddeder. Eski 15 saniyelik profil ayrıdır.

### 046. Fotoğraf ve ses aynı anıda saklanırken neye dikkat edilir?

Belge boyutu ve medya alanlarının toplamı önemlidir. 820 KB ses üst sınırı, 120 KB fotoğraf ve alan metadata'sı için yer bırakacak şekilde seçilmiştir; bu tam kapasite garantisi değildir. Anı ve ses kaydının geçerli biçimi/düzenleme akışı ayrı doğrulanır. Büyük dosyalar sessizce kırpılmamalı, kullanıcıya hata gösterilmelidir.

### 047. 333 çıkartma ağdan mı indiriliyor?

Yerleşik Rex/Teddy çıkartma koleksiyonunun katalog ve görsel varlıkları istemcidedir. Mesaj, tanımlı çıkartma kimliği taşır; alıcı aynı katalogdan çizer. Kişisel çıkartma ayrı foto/medya verisidir ve boyut/üyelik sınırı uygulanır. Böylece her yerleşik çıkartmayı yeniden yüklemek gerekmez. Son 20'nin kalıcı FIFO olması sonraki geliştirme isteğidir.

### 048. Kişisel çıkartma ve fotoğraf düzenleyici hangi katmanda?

photoEditor.ts, photoInk.ts, photoCaption.ts, photoStickers.ts ve personalSticker.ts görsel düzenleme, işaretleme ve kişisel çıkartma kararlarını ayırır. Kamera/galeri izinleri ve düzenleyicide hazırlama istemci tarafındadır. Gönderilen görüntü yine geçerli format, boyut ve yetki kurallarından geçer.

### 049. Tek görünümlük fotoğraf neden yayınlanmadı?

İlk plan, süreli ve yalnız bir açma hakkı olan fotoğraftı. Spark istemci tabanlı Firestore erişiminde içeriğin gerçekten tek teslim edilmesini atomik ve güvenilir biçimde garanti edecek sunucu aracısı yoktu. Ayrı servis denendi fakat güvenlik/ücretsiz plan koşulları nedeniyle c155572 sürümünde özellik kapatıldı. Normal fotoğraf gönderimi farklıdır. Henüz sağlamadığı bir özelliği mağazada varmış gibi anlatmam.

### 050. GPS konumunu kim yönetiyor? Sürekli takip mi yapılıyor?

İşletim sistemi izinleri ve location.ts konum yakalama akışını yönetir; uygulama isteğe bağlı son ölçümü partnerle paylaşır. Konum doğruluk değeri, yakalanma zamanı ve paylaşım sürümü ile tutulur. Uygulama kullanıcının her an nerede olduğuna dair kesin ve sürekli takip garantisi vermez; paylaşım kapalıyken erişim engellenir.

### 051. Konumu kapattıktan sonra eski callback gelirse ne olur?

setLocationSharing her değişimde UUID version üretir ve rıza belgesini yazar; kapatırken konum kaydı aynı batch'te kaldırılır. publishLocation çift ve version bağlamıyla kayıt gönderir; kurallar aktif eşleşme ve güncel rızayı denetler. Böylece gecikmiş eski konum güncellemesinin yeni izin gibi kabul edilmesi önlenmeye çalışılır.

### 052. Ortak görev ile Anılar verileri nasıl ayrılır?

Görev, mesaj sistemi içinde görev türü ve task_scope içeren kayıt olarak tutulabilir. Partner görevi ile iki ayrı kişinin onayını gerektiren ortak görev farklı kurallardır. Anılar tarihli notes koleksiyonudur; tamamlanan görev anıya bağlanabilir, ancak görevin onaylanması ile anı kaydının oluşması aynı işlem değildir.

### 053. Task board neden yalnız açık görevlerden oluşmuyor?

taskBoard.ts görevleri yours, waiting ve finished bölümlerine ayırır; bitenler için yakın geçmişte sınırlı gösterim (5) vardır. Açık görevler ile sohbet geçmişindeki görevler farklı sorgular olabilir. Bu düzen kullanıcıya kimin aksiyonunun beklendiğini açık gösterir; görev hatırlatıcıları ve ortak anı ekleme sonraki sürüm planıdır.

### 054. Birden çok dil ve tema nasıl yönetiliyor?

i18n/catalog.ts, provider.tsx ve çeviri yardımcıları mesaj/etiket kaynaklarını ve kullanıcının dil tercihini yönetir. Tema tercihinde açık, koyu veya sistem; arka planda 11 hazır görsel veya yerel fotoğraf kullanılır. Kullanıcının kendi tercihi cihazda saklanır. Uygulama çevirisi ile App Store açıklaması/izin metni/push içeriği ayrı katmanlardır.

### 055. Bildirim mimarisini baştan sona anlat.

Gerekli olay ortak veri kaydıyla ilişkilendirilir. İzinli cihazın kayıtlı push belirteci ve tercihleri kontrol edilerek bildirim kuyruğu hazırlanır; ayrı Cloudflare aktarım servisi Expo Push/APNs güzergâhında iletim yapar. APNs iOS'a ulaştırır. Uygulamanın gönderdiği olay, push servisi kabulü ve cihazda görülen bildirim ayrı kanıt basamaklarıdır.

### 056. Bildirim önizlemesinde neden fotoğraf içeriği yok?

Gizlilik için önizleme varsayılan olarak kapalı tutulur; açıldığında uygun düz metnin kısa özeti gösterilebilir. Medya için sadece tür etiketi tercih edilir, dosya veya kişisel görüntü bildirime taşınmaz. OS'nin kendi önizleme ve ses izinleri son kararı etkileyebilir. Bu nedenle kullanıcı tercihi açık olsa da her sistem durumunda aynı görünüm garanti değildir.

### 057. Bildirim neden bazen geç gelir veya okunduğunda silinmez?

Push dağıtımı ağ, APNs planlaması ve cihaz durumu tarafından etkilenir. Uygulama ön planda sohbeti izlerken gereksiz bildirim bastırma, daha önce görüntülenen/yanıtlanan bildirimleri temizleme ve tekrar iletim önleme ayrı işlemlerdir. Mevcut kullanıcı geri bildirimi bu konularda açık hata gösterdi; sonraki sürümde gerçek mesaj kimliği ve teslim/okundu yaşam döngüsüyle test edilecek.

### 058. Firestore kotası dolarsa nasıl davranıyor?

sparkWrite yardımcısı resource-exhausted durumunda kullanıcıya anlaşılır kota mesajı gösterir ve gerekli olmayan yazıları bir süre (kodda 120 saniye) durdurur. Bu, tekrar tekrar hata üretmeyi azaltır. Fakat kotaların her zaman yeterli olduğu veya gerekli işlerin mutlaka tamamlanacağı anlamına gelmez.


## 4. BizBize — alternatif PostgreSQL sürümü ve kod savunması

### 059. PostgreSQL sürümünün katmanları nelerdir?

React Native/Expo istemcisi HTTP API'ye gider. Fastify app.ts rota, istek sınırları ve güvenli yanıtları; auth.ts kimlik/oturum; actions.ts alan işlemleri; db.ts SQL erişimi ve migrations şemayı; mail.ts posta kuyruğunu yönetir. PostgreSQL kalıcı veridir. Yerel çalıştırmada Docker Compose API, DB ve Mailpit'i birlikte başlatır.

### 060. Fastify ne işe yarar? REST nedir?

Fastify Node.js HTTP sunucu framework'üdür; endpoint, istek gövdesi, durum kodu ve doğrulama gibi sınırları yönetir. REST, kaynaklar ve HTTP yöntemleri üzerinden istemci-sunucu ilişkisinin ifade edilmesidir. Örneğin oturum doğrulaması ve alan işlemlerinin HTTP sözleşmelerine ayrılması, UI'nın veritabanıyla doğrudan konuşmasını engeller.

### 061. SQL tabloları ve ilişkileri nasıl modellenmiş?

001_initial.sql içinde users, sessions, email_codes, couples, members, invites, blocks, photos, memories, messages, locations, rate_limits, reports ve posta kuyruğu gibi tablolar var. Foreign key ilişkileri ve unique/check kısıtları, yanlış üyelik ve geçersiz referansları veritabanında da sınırlar. Çift ve tarih tabanlı indeksler sorgu maliyetini azaltmayı amaçlar.

### 062. PostgreSQL'de parola ve session nasıl saklanıyor?

Parola rastgele salt ile scrypt özetine dönüştürülür; düz metin parola saklanmaz. Oturum tokenı 256 bit rastgele opak değer, veritabanında yalnız SHA-256 özeti tutulur. Mevcut oturum 7 günlüktür; kayan yenileme yoktur. Bu açıklama PostgreSQL edisyonu içindir, Firebase Auth'a ait parola hashing uygulamasını açıklamıyorum.

### 063. Hash ile şifreleme farkı nedir?

Hash tek yönlü özet, şifreleme anahtarla tersine çevrilebilen dönüşümdür. Parola doğrulamada scrypt + salt uygun maliyetli bir tek yönlü doğrulama sağlar. Oturum tokenı yüksek entropili olduğu için sunucuda SHA-256 özeti ile aranabilir. Şifreleme ihtiyacı olan geçici e-posta kodu gibi veriler için ayrı anahtar yönetimi gerekir.

### 064. Web ve native oturum güvenliği neden farklı?

Bu edisyonda web, HttpOnly ve SameSite=Lax çerezi kullanır; production Secure ve __Host- koşulları vardır. Native istemci tokenı SecureStore içinde saklar ve Bearer olarak gönderir. HttpOnly JavaScript erişimini sınırlar, XSS/CSRF risklerinin hepsini ortadan kaldırmaz. Firewall, HTTPS, CORS ve doğru origin kontrolü ek savunmadır.

### 065. CORS nedir, kimlik doğrulama mıdır?

CORS, tarayıcının bir origin'in diğer origin'e erişimini nasıl kontrol edeceğini belirler. Sunucuyu doğrudan HTTP isteği gönderen herkese karşı otomatik yetkilendirmez. API her istekte oturum ve nesne sahipliğini ayrıca kontrol etmelidir. Üretim web origin listesi wildcard yerine izinli adreslerle sınırlandırılır.

### 066. Rate limiting neden var ve kusuru ne olabilir?

Hız sınırlaması, kimlik ve medya işlemlerinde aşırı istekleri azaltır. Tasarımda saldırı trafiği ile meşru kullanıcının erişimi arasında denge gerekir. Hesap ve istemci bazlı sınırlar, artan gecikme, doğru hata kodu ve negatif testler değerlendirilmelidir. Bu konu kendi API edisyonuna aittir.

### 067. SQL injection riskine nasıl yaklaşılır?

Değerleri SQL metnine doğrudan birleştirmek yerine sürücünün parametreli sorguları kullanılmalı, tablo/kolon gibi dinamik tanımlayıcılar izinli listeden seçilmelidir. Validasyon, yetki ve en az ayrıcalıklı DB rolü ek koruma sağlar. Her satırın manuel güvenlik denetiminden geçmiş olduğunu iddia etmem; kaynak ve test kapsamı önemlidir.

### 068. Neden bir API'yi Docker'la çalıştırdın?

API, DB ve yerel SMTP yakalayıcıyı tutarlı ve yeniden üretilebilir bir ortamda çalıştırmak için. npm run backend:up bu servisleri başlatır; Mailpit, doğrulama kodunun gerçek Gmail'e gitmeden görülmesini sağlar. Yerel test hesabı, canlı Firebase hesabı değildir. backend:down servisleri durdurur, veri volume'ünü korur.

### 069. Neden gerçek Firebase hesaplarını PostgreSQL'e otomatik taşıyamıyoruz?

Kimlik altyapısı, parola koruma biçimi, belge/tablo yapısı ve geçerli rıza sözleşmeleri farklı. Veri göçü eşleştirme, sahiplik, doğrulama, kullanıcı bilgilendirmesi, yedekleme ve geri dönüş planı gerektirir. Aynı kullanıcı arayüzünün olması iki veritabanının aynı içerikte olduğu anlamına gelmez.

### 070. PostgreSQL edisyonu için iyileştirme öncelikleri nelerdir?

Oturumun yenilenmesi ve ağ hatalarının yönetimi, medya yükleme/önbellek maliyeti, kullanıcı başına kaynak sınırları ve giriş denemelerinin adil sınırlandırılması geliştirme alanlarıdır. Bu, ayrı PostgreSQL edisyonunun teknik değerlendirmesidir; iOS Spark mağaza sürümüyle birleştirilmemelidir. Her iyileştirme ayrı doğrulama ve regresyon testi gerektirir.

### 071. Firebase mi PostgreSQL mi daha iyi?

Tek bir doğru yok. Firebase hızlı prototipleme, yönetilen Auth ve gerçek zamanlı veri avantajı sağlar; kota, veri modeli ve hizmet bağımlılığı dezavantajları vardır. PostgreSQL ilişkisel kurallar, sorgu esnekliği ve özel API denetimi sağlar; güvenlik, yedek, SMTP, hosting ve operasyon sorumluluğunu artırır. Ben küçük ücretsiz iOS yayınında Spark'ı, dersin teknik karşılaştırmasında iki mimariyi ayırdım.


## 5. Test, teknik karar ve Apple yayın süreci

### 072. Test türlerini ayırarak anlatır mısın?

Unit test tek helper/model davranışını sınar; integration test birden fazla katmanın birlikte çalışmasını doğrular; UI testi gerçek ekrana dokunma, yazma ve gezinme yapar. Simulator/Android emulator fiziksel cihaz değildir. Kullanıcı kabul testi gerçek telefon, izin ve ağ koşullarını içerir; mağaza onayı ise Apple'ın inceleme kararıdır.

### 073. BizBize'de hangi testleri yaptınız?

Sürüm geçmişinde TypeScript/lint, saf policy testleri, Firebase Emulator güvenlik kuralları, iki hesap üyelik/teslim/rıza akışları, iPhone/iPad simülatör ve iki fiziksel iPhone kabulü yer alır. c155572 öncesi son aday için 233 yerel test geçtiği kayıtlıdır. Her tarihli CI raporu farklı kapsamda olduğundan sayıları birleştirip bütün özelliklerin tüm cihazlarda test edildiğini söylemem.

### 074. Negatif test nedir? İki örnek ver.

Olumlu senaryo başarılı işlemi, negatif test geçersiz veya izinsiz işlem karşısında doğru reddi sınar. BizBize'de üçüncü hesabın başka çiftin mesajını okuması reddedilmeli; aynı davete ikinci katılımcıdan sonra katılma engellenmeli. Staj Defterim'de aynı güne ikinci günlük, geçersiz fotoğraf ve bozuk indeks kontrollü hata vermeli; eski geçerli kayıt korunmalı.

### 075. Regresyon testi ne demek?

Bir hata düzeltilirken önceki doğru davranışın bozulmadığını kontrol eder. Örneğin Build 3 klavye düzeltmesi yaparken kayıt ekranındaki yazı alanlarının odağı ve kaydırmadan sonra kapanması; tek gün Word seçerken toplu Word kapağı ve gün sırasının korunması gerekir. BizBize medya değişikliğinde metin gönderimi ve üyelik/izin kuralları yeniden denetlenir.

### 076. GitHub Actions nedir ve neden kullandın?

GitHub'ın CI otomasyonudur. Commit/PR veya manuel çalıştırmada belirli işletim sistemi ve araç zincirinde kod derlenebilir, testler yürütülebilir ve artefakt üretilebilir. Windows bilgisayarda Xcode bulunmadığı için macOS runner ile native arşiv ve simülatör doğrulaması yaptık. Runner kapasitesi, başarısızlık veya iptal uygulama kodu hatasıyla aynı değildir.

### 077. CI ve CD arasındaki fark?

CI kod değişikliklerini sık derleyip otomatik testlerle birleştirme yaklaşımıdır. Continuous Delivery, doğrulanmış paketi yayınlanabilir hale getirme; Continuous Deployment ise onaylı kurallarla üretime otomatik dağıtma anlamına gelebilir. Bizde test/derleme ile Apple'a gerçek gönderim ve otomatik/manuel yayın ayarları ayrıdır; tüm CI sonucu mağazada yayınlanmaz.

### 078. Git commit, branch, PR ve tag nedir?

Commit kaynak dosyaların belirli bir anlık görüntüsünü tanımlayan SHA içerir. Branch hareket eden bir commit göstergesidir; PR iki dal arasındaki değişikliklerin incelenmesi/birleştirilmesi teklifidir. Tag belirli bir revizyonu sabitlemek için kullanılabilir. App Store sürümü/Build numarası ile commit aynı formatta değildir, yayın belgesinde eşleştirmek gerekir.

### 079. Git clone sırasında RPC failed veya early EOF görülürse ne yapılır?

HTTP aktarımı tamamlanmadan kesildiğinde Git paketi eksik kalabilir. Yeni ve ayrı bir klasöre HTTP/1.1 ile depth=1 ve single-branch kullanılarak güncel çalışma ağacı daha küçük bir aktarım olarak alınabilir. Bu uygulamanın derleme hatası değildir; eksik depoda paket yöneticisi çalıştırılmamalıdır.

### 080. Node.js, npm, package.json ve package-lock.json nedir?

Node.js JavaScript çalışma zamanıdır; npm paket yöneticisidir. package.json bağımlılık aralıklarını ve çalışma komutlarını tanımlar, package-lock.json çözülmüş kesin bağımlılık ağını sabitler. npm ci mevcut lock ile temiz ve tekrar üretilebilir kurulum yapar. Proje kökü dışından çalışırsa package.json/lock bulunamaz. Flutter tarafında benzer proje manifesti pubspec.yaml'dır.

### 081. IPA, APK, Xcode archive ve PKG arasındaki fark?

IPA, imzalanabilen iOS uygulama paketi; APK Android uygulama paketi; .xcarchive Xcode derleme/arşiv çıktısı; Mac App Store için PKG imzalı yükleme paketi olabilir. Arşivin başarılı üretilmesi tek başına geçerli cihaz imzası veya Apple inceleme onayı değildir. Her platformun uygun paketini kullanmak gerekir.

### 082. Bundle identifier neden önemli?

Apple uygulamanın kimliğini bundle identifier üzerinden ilişkilendirir. Sürüm güncellemesi, sertifika/provisioning profile yetkileri ve App Store Connect kaydı doğru uygulama kimliğiyle uyumlu olmalıdır. Android package name benzer kimlik işlevini görür. Adı görünümde değiştirmek kimliği değiştirmeyi gerektirmez.

### 083. Sürüm numarası ile build numarası farkı ne?

Version kullanıcıya görünen sürüm etiketidir; build her teslim edilen ikili paketin ayırt edilmesinde kullanılır. Staj Defterim 1.0 (3), BizBize mobil 0.1.3 (12), ayrı Mac 0.1.3 (14). Aynı sürüm altında bir düzeltme yeni build ile sunulabilir; Build 2 gibi bir aday mağazaya hiç gönderilmemiş olabilir.

### 084. Code signing nedir? Neden imza gerekiyor?

İmza uygulamanın yetkili geliştirici tarafından üretildiğini ve imza kapsamındaki içeriğin değiştirilmediğini doğrulamaya yardımcı olur. Sertifika kimlik ve açık anahtar bilgisi, özel anahtar imza üretimini sağlar; provisioning profile uygulama, ekip, yetkiler ve dağıtım türü ilişkisini sınırlar. İmza, uygulamanın her davranışının güvenli veya hatasız olduğunu kanıtlamaz.

### 085. Ad Hoc paket ile App Store dağıtımı farkı?

Ad Hoc cihaz listesinde kayıtlı iPhone'lara imzalı test kurulumu sağlar; liste dışında yükleme kabul edilmeyebilir. App Store dağıtımı Apple'ın inceleme ve dağıtım hattına uygun ayrı sertifika/profil/paket ister. BizBize Build 12 iki iPhone'da denendi, aynı kod mağaza için dağıtım imzasıyla hazırlandı. Test IPA'sı doğrudan App Store ürünü değildir.

### 086. Mac bilgisayarın olmadan iOS derlemesini nasıl yaptın?

Kaynak kod GitHub'da, geliştirici çalışması Windows'ta sürdürüldü. macOS çalıştırıcısı olan CI üzerinde Xcode arşiv ve simülatör testleri yapıldı. Ardından yetkili imzalama profili ve dağıtım adımlarıyla paket elde edildi. Fiziksel telefon kurulumu Windows USB araçlarıyla ayrı test edildi; Windows üzerinde Xcode/SpriteKit simülatörü çalıştırmış değilim.

### 087. App Store Connect ve App Review farkı nedir?

Connect mağaza kaydını, metadata, görseller, sürüm, derleme ve başvuruyu yönettiğimiz portaldır. App Review Apple'ın yüklenen paketi teknik ve içerik kuralları bakımından incelemesidir. Paketin işlenmesi, seçilmesi, inceleme kuyruğuna gönderilmesi, onay ve public listede görünmesi ayrı durumlardır.

### 088. BizBize'de Apple Mac Build 13'ü neden kabul etmedi?

Yükleme işlemesinde ITMS-90242 (geçerli LSApplicationCategoryType eksikliği) ve ITMS-90255 (kurulum paketinde yalnız root'un okuyabildiği dosyalar) bildirildi. Bunlar Mac paketi doğrulamasında gerçek engellerdi. Build 14'te kategori ve kurulan dosyaların erişim kipleri doğrulandı, imzalı paket yeniden yüklendi ve incelemeye gönderildi. Bu iPhone/iPad Build 12'nin yeniden reddedildiği anlamına gelmez.

### 089. Mac Catalyst nedir? Neden Mac ayrı incelemeye girdi?

Mac Catalyst, uygun iPad/iOS uygulama kodundan macOS için hedef oluşturmayı sağlayan Apple teknolojisidir. Native modül, menü/pencere, sandbox izinleri ve paketleme farklılıkları nedeniyle ayrı doğrulanması gerekir. Apple Silicon hedefi için Mac 0.1.3 (14) 22 Aralık'ta incelemeye gönderildi; güncel onay/public Mac yayını henüz doğrulanmadı. iPhone/iPad mağazada 0.1.3 (12) ise 21 Aralık'ta zaten yayındaydı.

### 090. Mağaza görsellerini ve gizlilik beyanını nasıl hazırladın?

Gerçek simülatör ekranları ve kişisel olmayan örnek verilerle iPhone/iPad ve Mac ayrı ölçülerde oluşturuldu. BizBize için sekiz dilde metadata ve destek bilgileri, Staj Defterim için Türkçe ilk mağaza kapsamı belgelendi. Veri işleme beyanı gerçek özelliklerle eşleşmeli, örneğin uçtan uca şifreleme veya canlı doğrulanmamış işlevler varmış gibi sunulmamalıdır.

### 091. App Store'a gönderince hemen yayınlanıyor mu?

Hayır, Apple paketi işler ve inceleme kararı verir; onay sonrası otomatik veya manuel yayın ayarı farklıdır. Staj Defterim 10 Aralık'ta 1.0 (3) Ready for Distribution ile Türkiye mağazasında doğrulandı. BizBize iOS 0.1.3 (12) 21 Aralık'ta canlı; Mac Build 14 otomatik yayın seçili fakat karar doğrulanmadı. Bölge seçimi tek başına o bölgeden indirme kanıtı değildir.

### 092. KVKK/GDPR uyumunu nasıl savunursun?

Veri minimizasyonu, rıza temelli konum, yetki kontrolü, hesap silme, gizlilik bilgisi ve gereksiz üçüncü taraf SDK kullanmama gibi teknik tedbirleri anlatırım. Teknik tedbirler tek başına tam hukuki uyumun ispatı değildir. BizBize bulut hizmetleri ve sınır ötesi işleme; Staj yerel veri ve kullanıcı tarafından DOCX paylaşımı açısından farklı risk taşır. Hukuki değerlendirme ayrıca yürütülmelidir.

### 093. Testte gerçek kullanıcı verileri neden kullanılmıyor?

Kişisel sohbet, konum, fotoğraf ve öğrenci bilgileri test çıktısı veya public repo aracılığıyla açığa çıkabilir. Sentetik hesaplar, örnek günler ve kurgusal görseller eşdeğer iş akışını kişisel bilgi açmadan gösterebilir. Test parolaları, cihaz belirteçleri, imza sertifikasının özel anahtarı, özel IP ve canlı erişim bilgileri sunumlarda yer almamalıdır.

### 094. Ürünlerinizde en büyük teknik fark?

Staj Defterim yerel-first, tek cihazlı, hesap gerektirmeyen dosya/Word üretimi üzerine kurulu. BizBize iki kullanıcının paylaşılan ve ağ üzerinden eşitlenen verisi için kimlik, yetki, eşzamanlılık, bildirim ve dağıtık durum yönetimine ihtiyaç duyar. Yerel saklama yeterli olmadığında uzak servis kullanılır; her ürüne aynı mimariyi dayatmadım.

### 095. Hangi tasarım kararını değiştirmek isterdin?

BizBize'de gerçek teslim makbuzunun yeniden denenmesi, ön planda bildirim bastırma/temizleme ve medya ölçeklenmesi; Staj'da güvenli dışa aktarılabilir yedek, daha kapsamlı cihaz kabulü ve büyük indeksler için ölçüm düşünülebilir. Değişiklikleri test ve kullanıcı geri bildirimiyle doğrular, mevcut çalışan sürümü sessizce bozmazdım.

### 096. Kullanıcı sayıları, hız veya güvenlik başarısı hakkında hangi sayıları söylemelisin?

Yalnızca doğrulanmış sayıları. 333 çıkartma, 120 mesaj sorgu sınırı, 200 anı limiti, ses kaydı süre/boyutları gibi kaynakla doğrulanan ürün değerleri; tarihli test sonuçları ayrı. App Store indirme/rating sayısı ayrıca gerçek Analytics/Sales and Trends verisi gerektirir. Testin geçmesi hız rekoru, popülerlik veya güvenlik sertifikası anlamına gelmez.


## 6. Teknik savunma ve canlı gösterim

### 097. Geliştirme dalı, önizleme ve mağaza sürümü nasıl ayrılır?

BizBize main dalı PostgreSQL vaka çalışmasıdır; telefondaki iOS uygulamasının kesin kaynağı c155572. Bugün indirilen ios/firebase-spark-notes branch head'i ayrıca değişmiş olabilir; web örnek dünyası yalnız önizlemedir. Staj Defterim Android Flutter gösterimi ayrı edisyon; Apple ürününün asıl kaynağı b28de7c'dir. Hangi ortamı gösterdiğimi söyler, mağazadaki gerçek uygulamayı iPhone'dan açarım.

### 098. Canlı BizBize gösteriminde nereden başlamalısın?

Önce web önizlemesinde karşılama, örnek eşleşme, sohbet, sticker, görev, Anılar, konum ve ayarları göster. Gerçek hesap değilse sentetik örnek veri olduğunu belirt; gerçek paylaşım akışı gerekiyorsa iPhone uygulamasını göster. Sonra VS Code'da Home.tsx, store.tsx, firebase.ts, sparkNotes.ts, firestore.spark.rules ve ilgili policy dosyalarını aç.

### 099. BizBize için Windows'ta komutlar ne?

Doğru klasörde önce bir kez npm ci (bağımlılıklar önceden kuruluysa tekrar gerekmez). PowerShell'de $env:EXPO_PUBLIC_FIREBASE_PRODUCT="spark-notes" ardından npm run web. Örnek dünyayı keşfet ile yerel önizleme. PostgreSQL main edisyonu ise Node.js ve Docker Desktop ile npm ci, npm run backend:up, npm run web; Mailpit localhost:8025. İki modun verisi aynı değildir.

### 100. Npm ci veya flutter run proje kökü bulunamadı derse?

İlk olarak terminalin gerçekten package.json veya pubspec.yaml içeren klasörde olduğunu doğrularım (PowerShell Get-Location, Get-ChildItem). VS Code'da üst klasör açmak terminalin otomatik alt proje dizininde olduğunu garanti etmez. Eksik dosya hatası framework veya uygulama kaynak kodunun bozuk olduğunu göstermez. Doğru klasöre cd yaptıktan sonra komutu çalıştırırım.

### 101. Flutter emülatörü listede var ama flutter run cihaz bulamıyor, neden?

flutter emulators kurulu sanal aygıtları, flutter devices ise bağlı ve kullanılabilir cihazları listeler. SDK platform-tools/adb.exe devices -l boşsa emülatör ADB'ye henüz bağlanmamış olabilir. Android emülatörünü ayrı işlemde başlatıp tamamen açılmasını bekledik; gerektiğinde ADB sunucusunu yeniden başlattık. flutter create . mevcut projeyi değiştireceği için çözüm olarak kullanılmamalı.

### 102. İşlem akışını bir kaynak fonksiyonu üzerinden açıklayabilir misiniz?

BizBize için joinPair: kodu normalize et, transaction'da profil ve davet durumunu oku, kendine/aktif çifte/süresi dolmuş koda izin verme, pending daveti iki üyeli active yap ve profili aynı transaction'da bağla. Staj için JournalStore.commit: yeni medyayı yaz, JSON indeksini atomik kaydet, hata halinde yeni medyayı temizle, başarıdan sonra yetimleri sil. İkisinde de hata yolunu ve korunan veri değişmezini anlatmak önemlidir.

### 103. Bir saldırgan uygulamanın arayüzünü değiştirirse ne yaparsın?

Arayüz kısıtının güvenlik olmadığı varsayımıyla sunucu/kural tarafında kimlik, üyelik ve şema doğrulamasını yürütürüm. Testte geçerli hesapla izinsiz talep yapar ve sunucu reddini kontrol ederim. Staj'da satıcının backend verisi yok; yerel sandbox ve OS izinleri önemli. Root/jailbreak gibi cihaz güvenliğinin kırıldığı durumlara kesin koruma iddia etmem.

### 104. Veri kaybı ve performans arasında nasıl karar verdin?

Staj'da önce yeni medya, sonra atomik indeks ve ancak başarıdan sonra temizleme veri bütünlüğünü öncelikli kılar. BizBize'de tutarlı transaction, sınırlı sorgu ve izin denetimi doğruluğu korur, ancak ağ maliyeti vardır. Bir tek hız ölçüsü bütün kaliteyi temsil etmez; hata, gecikme, görünürlük ve maliyeti beraber değerlendiririm.

### 105. Hataları nasıl bulup çözdüğünü iki örnekle anlat?

Staj Build 2 klavye kabulünde sorun çıkınca Build 3'te doğal kaydırmalı klavye davranışı ve seçili günlük exportSnapshot ayrı doğrulandı. BizBize Mac Build 13 Apple'ın kategori ve kurulum izin hatasına takılınca Build 14'te Info.plist kategori ve kurulu dosya modları doğrulandı. Her iki örnekte de sadece değişiklik değil, kabul koşulu ve yeni test kanıtı önemlidir.

### 106. Bütün özelliklerin çalıştığını iddia etmek doğru mu?

İncelenen mağaza sürümlerinin doğrulanmış kapsamını söylerim. BizBize normal fotoğraf, 5 dk ses, mesaj, sticker, görev ve Anılar gibi akışlarla yayınlandı; tek görünümlük fotoğraf yok, teslim/notification iyileştirmeleri açık iş. Staj temel kayıt, fotoğraf, ses ve DOCX akışları doğrulandı; cihaz üstü Türkçe döküm cihaz desteğine bağlı. Tüm cihazlarda her izin kombinasyonunun test edildiği iddiasında bulunmam.

### 107. Ders ve teknik gösterimlerde neden sentetik test verileri kullanılır?

Ürün gerçek kişisel veri sakladığı için ders gösteriminde örnek dünyayı ve sentetik kayıtları kullanmak daha güvenlidir. Gerçek iPhone göstergesinde de kişisel sohbet ve staj içeriği yerine kurgusal örnek açarım. Bu, uygulamanın ana işleyişini göstermek için yeterlidir; kimlik bilgisi veya özel kullanıcı verisi paylaşmak teknik kanıtın gerekli parçası değildir.

### 108. Yapay zekâ desteği ile geliştirme ve ürün özellikleri nasıl ayrılır?

Teknik belgelerde yapay zekâ destekli geliştirme ile ürünün kendi işlevleri birbirinden ayrılır. Geliştirici problem, kapsam, tasarım kararları, kaynak kod ve doğrulanmış test sonuçlarını açıklayabilmelidir. Staj Defterim'in Speech tanıması yerleşik cihaz modelini kullanır; BizBize ise üretken yapay zekâ sohbet robotu değildir.

### 109. Canlı gösterimde internet bağlantısı kesilirse ne yapılır?

Önceden npm/flutter bağımlılıklarını kur, emülatörü başlatıp dene, PDF'leri ve repo kodlarını çevrimdışı erişilebilir tut. BizBize'nin web örnek dünyası gerçek hesabın online eşitlenmesine ihtiyaç duymadan sunum amaçlı kullanılabilir; gerçek canlı ağ akışını garanti etmez. Staj Defterim yerel not ve Word üretimini çevrimdışı gösterebilir. Canlı hizmet kesilirse bunu açıkça belirt, sahte başarılı test gösterme.


## Kaynaklar

- [iOS kaynak c155572](https://github.com/sanlibrk/BizBize-Hasbihal-Mobil-Uygulama/tree/c1555729d67f2c82b35deb6876ac4ba17f8f355f)
- [Akademik rapor ve sunum](https://github.com/sanlibrk/BizBize-Hasbihal-Mobil-Uygulama/tree/main/docs/academic)
- [PostgreSQL edisyonu](https://github.com/sanlibrk/BizBize-Hasbihal-Mobil-Uygulama/blob/main/docs/BACKEND_EDITION.md)
- [Yerel kurulum](https://github.com/sanlibrk/BizBize-Hasbihal-Mobil-Uygulama/blob/main/docs/BACKEND_SETUP.md)
- [Mobil Build 12 ve Mac Build 14 kayıtları](https://github.com/sanlibrk/BizBize-Hasbihal-Mobil-Uygulama/tree/main/docs/releases)
