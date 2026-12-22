# BizBize Hasbihal: İki kişilik mobil uygulamanın tasarımı, doğrulanması ve dağıtımı

**Mobil Uygulama Geliştirme · Akademik Proje Raporu**<br>
**Hazırlayan:** Burak Şanlı<br>
**Rapor kesiti:** 22 Aralık 2026<br>
**İncelenen sürüm:** iOS/iPadOS 0.1.3 (12) Türkiye mağaza kaydı; Apple Silicon macOS 0.1.3 (14) inceleme başvurusu.<br>
**Karşılaştırma:** Önceki 0.1.2 yayını, ayrı Mac Catalyst doğrulaması ve geliştirme dalları.

## Öz

BizBize Hasbihal, birbirini tanıyan iki kişinin davet koduyla kurduğu kapalı bir iletişim alanıdır. Sohbet merkezde, isteğe bağlı son konum ve tarihli Anılar yan sekmelerdedir. Çalışma üç soruyu ele alır: özel içerik doğru iki kişiye nasıl bağlanır, metinden görsel ve sese genişlerken ücretsiz Firebase Spark pilotunun sınırları nasıl korunur, kaynakta bulunan işlev ile cihaz ve mağaza kanıtı nasıl ayrılır? Expo, React Native, TypeScript ve Expo Router istemciyi; Firebase Auth ve Cloud Firestore ise iOS pilotunun kimlik, veri ve erişim katmanını oluşturur. Bildirim gönderiminde ayrı bir sınırlandırılmış relay Expo/APNs yolunu kullanır. Kaynak, kural emülatörü, native arşiv, imzalı telefon paketi, iki cihazlı kabul ve halka açık mağaza kanıtları birbirinin yerine kullanılmaz. Derleme 12 için telefon test paketi iki kayıtlı iPhone’da kullanıcı kabulü aldı. Aynı ürün kaynağı iPhone ve iPad için Türkiye App Store’da 0.1.3 olarak yayımlandı. Apple Silicon Mac Catalyst için yedi sentetik arayüz kontrolü geçti; imzalı 0.1.3 (14) Apple incelemesine gönderildi. Mac henüz mağazada yayımlanmadı. Bu sonuç tüm cihaz, izin ve arka plan senaryolarının doğrulandığı anlamına gelmez.

**Anahtar kelimeler:** mobil uygulama, React Native, Expo, Firebase Spark, erişim denetimi, mahremiyet, App Store Connect.

## Yönetici özeti: Üç güncel kesit ve bir tarihsel hat

| Kesit | Kanıt | Ne anlamına gelmez? |
|---|---|---|
| Son doğrulanan mobil mağaza sürümü | [Türkiye App Store, 0.1.3](https://apps.apple.com/tr/app/bizbize-hasbihal/id6843872472?l=tr) | Bu kayıt Mac yayınının veya her QA işlevinin kanıtı değildir. |
| İmzalı iPhone test paketi | 0.1.3 (12), [c155572](https://github.com/sanlibrk/BizBize-Hasbihal-Mobil-Uygulama/tree/c1555729d67f2c82b35deb6876ac4ba17f8f355f). Kayıtlı iki iPhone’da kullanıcı kabulü. | Test imzası mağaza imzası değildir; iPad ve Mac kapsamı ayrı kanıt ister. |
| Geliştirme ve QA | [Sohbet işlemleri QA kaynağı d0cbce1](https://github.com/sanlibrk/BizBize-Hasbihal-Mobil-Uygulama/commit/d0cbce1); süreli fotoğraf, mesaj düzenleme/silme ve başka kontrollü çalışmalar. | QA dalındaki kod, test paketine veya canlı hizmete kendiliğinden girmez. |
| Alternatif mimariler | [Fastify/PostgreSQL](../BACKEND_EDITION.md), [önceki Firebase](../FIREBASE_EDITION.md) ve [ayrı Flutter istemcisi](../../android-flutter/README.md). | Bunlar mağazadaki iOS paketinin çalışma ortamı değildir. |

## 1. Problem, hedef ve kapsam

Çıkış noktası, konuşmaların, yapılan planların, belirli bir güne ait notların ve rızaya bağlı konum paylaşımının genel bir sosyal ağa taşınmadan iki kişi arasında yönetilmesidir. Başka kullanıcıları keşfetme, herkese açık profil, kamusal akış ve kamusal sohbet kapsam dışıdır. Ürün adı cihazda **Biz Bize**, mağaza kaydında **BizBize Hasbihal**, GitHub deposunda **BizBize-Hasbihal-Mobil-Uygulama** olarak ayrılır. Depo adının değişmesi paket kimliğini değiştirmez.

Araştırma sorusu şudur: *Birlikte üretilen kayıtları aktif üyeliğe ve kullanıcı rızasına bağlayan bir iOS uygulaması, ücretsiz servis sınırları içinde nasıl geliştirilebilir ve hangi düzeyde kanıtla yayıma hazırlanabilir?* İnceleme üç yöntem kullanır: (1) seçim ve ödünleşimleri kaynak, kural ve yapılandırmayla eşleştirmek, (2) olumlu yol kadar yanlış üyelik, izin iptali, eski istemci ve bağlantı hatası gibi olumsuz koşulları da kaydetmek, (3) yapım, imza, test ve dış dağıtımın her biri için ayrı kabul kanıtı aramak. Bu çalışma bir kullanıcı memnuniyeti deneyi veya performans kıyası değildir. Dar yetki senaryoları, yapılandırma kontrolleri, cihaz regresyonları ve dağıtım geçişleriyle değerlendirilir. Ölçülmemiş hız, pil tüketimi, yüksek trafik kapasitesi veya kullanıcı kabulü iddia edilmez.

| Gereksinim | Tasarım karşılığı | Kabul ölçütü |
|---|---|---|
| İki kişilik alan | Doğrulanmış hesap, süreli davet ve aktif çift üyeliği | Üye okur; üçüncü veya doğrulanmamış hesap ortak veriye erişemez. |
| Sohbet ve ortak işler | Metin, medya, yanıt, arama, görevler | Aynı çiftin iki üyesi kayıtları görür; görev yetkisi ve onayları korunur. |
| Tarihli Anılar | Takvim, metin notu, fotoğraf/ kısa ses seçenekleri | Yazar düzenler; uygun eşleşme üyesi açar. Bir görevden mükerrer anı oluşmaz. |
| Mahrem profil ve durum | Profil, cihaz içi takma ad, paylaşım izinleri | Partner yalnız izin verilen durumu görür; takma ad ağda paylaşılmaz. |
| Konum rızası | Ayrı izinler, son ölçüm ve durdurma | Kapalı başlar; izin geri çekilince sonraki konum yazısı yeniden paylaşım başlatmaz. |
| Ücretsiz pilot | Authentication ve Firestore, küçük medya yükü, basamaklı etkinleştirme | Kota veya ağ hatası başarı gibi gösterilmez; ücretsiz kotalar kapasite garantisi sayılmaz. |
| Yayına hazırlık | Ayrı cihaz, mağaza ve gizlilik kontrolleri | Yalnız exact paket ve canlı hizmetle doğrulanan işlevler mağazada tanıtılır. |

## 2. Geliştirme yöntemi ve ürün kararları

İlk adım kimlik ile ilişkinin sınırını ayırmaktı. Kullanıcı giriş yapabilir ancak doğrulanmış e-posta ve geçerli eşleşme olmadan ortak alana geçemez. Uygulama çiftin durumunu öğrenmeden davet formuna atlamaz; hazır olan eşleşmede Sohbet’e açılır. Açılışta kısa Rex/Teddy görseli bekleme ekranının yerini alabilir; amacı mevcut beklemeyi daha anlaşılır kılmaktır, ölçülmüş hız kazanımı değildir. Temiz kurulum, hatalı kod, eski eşleşme, çevrimdışı açılış ve bağlantının geri gelmesi ayrı test edilir.

Sohbet’e ağırlık verirken Konum ile Anılar ayrı sekmede kalır. Görev ve arama başlıktan açılır; mesaj düzeni kendi içinde görev listesinin tamamını taşımak zorunda değildir. Yazarken kutunun iOS klavyesini takip etmesi ve kaydırınca doğal kapanması, tek başına ekran görüntüsüyle değerlendirilemez. Çıkartma paneli ve sistem klavyesi ayrı yüzeylerdir; birinin akıcılığı öbürünün başarılı olduğunu göstermez. Kamera kapama düğmesi sistem durum çubuğundan ayrılır; fotoğraf izni zaten varsa son görseller ek bir düğme olmadan gösterilebilir. İzin yokken seçim veya geri dönüş yolu korunmalıdır.

İlk Spark paketinde fotoğrafı kapsam dışı bırakma, depolamayı ve izinleri sadeleştirmek için alınmış tarihsel bir karardı. Güncel aday, sohbet ve Anılar’a küçük fotoğraf ve kısa ses yüklerini yeniden ekler. Ham kamera fotoğrafını olduğu gibi aktarmak yerine kullanım bağlamına göre işlenmiş sıkıştırılmış çıktı üretir. Bu tercih ayrı açık dosya URL’lerini azaltır; Firestore belge sınırları, indeks, okuma ve ağ maliyeti ise artık daha önemlidir. Fotoğraf ve sesin iki cihazda ulaşması, oynatılması ve yetkisiz erişimin reddedilmesi ayrı senaryolardır.

Hesapsız örnek dünya canlı kullanıcı verisi yerine sentetik içerik kullanır. Ders gösterimi ve mağaza çekimi için uygundur ancak üretim bağlantısı, gerçek hesap eşleşmesi veya APNs teslimi kanıtı değildir. Tarihsel Fastify/PostgreSQL hattı, uygulamanın auth, şema, e-posta ve moderasyon işletimini daha fazla üstlendiği ayrı bir karşılaştırmadır; Firebase ile aynı kullanıcı verisine otomatik geçiş yoktur.

## 3. Mimari ve araçların işlevi

Derleme 12 kesitinde istemci Expo SDK 58, React 19.3, React Native 0.88.1, TypeScript 6.0 ve Firebase JavaScript SDK 12.19.0 kullanır. Expo Router ekran gezinmesini, SecureStore native kimlik kalıcılığını, AsyncStorage bazı cihaz tercihlerini, React Native Maps/Expo Location isteğe bağlı konumu destekler. Expo Audio kayıt ve oynatma, Expo Camera ve sistem fotoğraf seçici ayrı izin yollarıyla medya üretimi, Expo Notifications bildirim kaydını yönetir. Bir kütüphanenin kaynak bağımlılığında bulunması, App Store sürümünde ilgili bayrağın açık olduğu anlamına gelmez.

| Katman | Bileşen | Sorumluluk |
|---|---|---|
| Gezinme ve ekranlar | `src/app`, `src/screens`, `src/components` | Eşleşme, Sohbet, Konum ve Anılar; izin, hata ve örnek dünya durumları. |
| Kimlik ve ortak alan | Firebase Auth, `src/lib/sparkNotes.ts` | Doğrulanmış oturum, üyelik, mesajlar, görevler, notlar ve ortak kayıt akışı. |
| Medya ve konum | Fotoğraf düzenleme, `voiceNote.ts`, `location.ts` | Cihazda işleme, ölçüm, izinler ve yaşam döngüsü. |
| Yetki ve şema | `firebase.spark.json`, Firestore kuralları ve indeksleri | Hesap/üyelik bağlamı, tür ve boyut sınırları, değişiklik yetkisi. |
| Uzaktan bildirim | `services/chat-push`, relay, Expo/APNs | Cihaz kaydı, izin, dar iş talebi, gönderim sonucu. |
| Native ve dağıtım | `app.json`, `app.config.js`, `eas.json`, GitHub Actions | Paket kimliği, sürüm, izin açıklaması, varlıklar, bayraklar ve imzalama sınırı. |

**Veri yolu:** Ekran eylemi istemci işlemine dönüşür. Auth kimliği ve aktif ilişki, veri isteğinin bağlamıdır. Firestore isteği kurallara göre kabul veya reddeder; sonuç arayüze ve izinli çift dinleyicilerine döner. Ayrı çalıştırılan bildirim göndericisi cihaz ayarlarını tekrar doğrular. Normal mesajın ulaştığına ilişkin uygulama işareti, APNs’nin bildirimi kabul etmesiyle aynı değildir.

**Ortam ayrımı:** Örnek mod yerel ve sentetiktir. Emülatör ayrı test projesi ve kurallar kullanır. Üretim, canlı Firebase ve bildirim sağlayıcısına bağlıdır. Yayın yapılandırmaları aynı GitHub deposundaki PostgreSQL/prototip koduyla karıştırılmaz. İmzalama anahtarları, cihaz kimlikleri, inceleme parolaları, bildirim belirteçleri ve özel hesap verileri açık belgelerde yayımlanmaz.

## 4. Veri modeli ve erişim kontrolü

| Birim | Kapsam ve yaşam döngüsü |
|---|---|
| `sparkUsers/{uid}` | Hesabın çift bağlantısını ve, uygun dalda, kendi profil alanlarını taşır. Yazma hesap sahibine bağlıdır; partnerin profil okuması ayrıca güvenlik kuralıyla sınırlandırılır. |
| `sparkPairs/{pairId}` | Davet ve ilişki durumu; bekleyen, aktif ve kapalı akışlar ayrıdır. |
| `sparkPairs/{pairId}/messages` | Gönderen, içerik türü, zaman, uygun alıntı ve makbuz alanları. Medya erişimi çift kapsamına bağlıdır. |
| `sparkPairs/{pairId}/notes` | Anı yazarı, tarih ve uygun medya. Düzenleme/silme sahiplik kontrolüne bağlıdır. |
| Rıza ve konum belgeleri | Rıza sürümü ile kişi başına son ölçüm. Sürekli rota geçmişi tutulması hedeflenmez. |
| Engeller, raporlar ve cihaz kayıtları | Engeller yeniden erişime sınır koyar; rapor kuyruğu sıradan istemci listesi değildir; bildirim cihaz kaydı sahibine özgüdür. |
| Tek görünümlük fotoğraf prototipi | Ayrı erişim/sona erme tasarımı. Doğrudan istemci okuması açık değildir; derleme 12 üretim kapsamına alınmadı. |

### 4.1. Kayıt, doğrulama ve davet

E-posta doğrulaması ve çift üyeliği ayrı eşiklerdir. Giriş sonrası kimlik güncellenir; kural, e-posta doğrulamasını arayüz düğmesinden bağımsız değerlendirir. Davet oluşturma ve katılma işlemi, davetin süresi ve mevcut ilişki durumu koşullarına bağlıdır. Bekleyen daveti kontrol edebilmek, aktif sohbeti okuyabilmekle aynı yetki değildir. Kaynak modelinde davet kodunun kendisi mesaj erişim kimliği değildir. Davet, yalnız bekleyen ilişkiyi ve sınırlı işlemi bulmaya yarar. Yazar yetkisi, sunucudaki üyelik ve kimlik üzerinden belirlenir; istemcinin formdan yolladığı bir görünen ad yazara dönüşmez. İki kişi sınırı için çiftin durumunun ve üyelik değişikliklerinin birlikte güncellenmesi gerekir. Davet kullanımından sonra üyeliğin iki tarafta tutarlı görünmesi, süresi dolmuş kodun yeni üyelik yaratmaması, engellenmiş hesabın yeniden eşleşememesi ve üçüncü hesabın ortak alana girememesi test hedefleridir.

### 4.2. Sohbet, teslim işaretleri ve yanıt gezintisi

Metin kutusu boşken mikrofon, yazı varken Gönder denetimi kullanılır. Kaydırarak veya seçeneklerden yanıt verilebilir. Alıntıya dokunma, mümkünse hedefi yerel konuşma listesinden bulur; eski hedef için çevresindeki sınırlı pencereyi yükler ve mesajı vurgular. Alıntı bir erişim anahtarı değildir; bulunamayan veya kullanıcının görme hakkı olmayan içerik açılmaz. Arama sonucu ve alıntıdan atlama iki ayrı sınama gerektirir.

Tek tik gönderim kaydı, gri çift tik alıcı cihazdaki teslim, mavi çift tik izinli okuma anlamında tasarlanmıştır. İşaretin gösterilmesi mesaj tipine, eski istemci uyumuna ve alıcı davranışına bağlıdır; çevrimiçi olmak tek başına okumak değildir. “Yazıyor”, çevrimiçi ve son görülme de aynı şey değildir. İzin kapalıyken yayımlanmaması, bağlantı koparken yanlış süreklilik iddiası olmaması ve yeni/önceki mesajlar arasındaki fark iki cihazla kontrol edilir. Fiziksel kabul eksiksiz tamamlanmadığı için mağaza vaadi olarak sunulmaz.

Yayımlanan derleme 12’nin kaynak yapılandırmasında mesaj düzenleme ve silme etkin; tek görünümlük fotoğraf kapalıdır. “Benden sil” yerel görünümü etkiler; ortak veriyi silmez. Gönderenin ilk 15 dakikada düzenleme veya herkesten silme hakkı istemci saatine değil yazma anı ve kayıtlı sunucu zamanına bağlanır. Herkesten silme, içerik yerine “Bu mesaj silindi” yer tutucusu bırakır. Önceden görülen, kopyalanan veya teslim edilmiş bildirimden okunan içerik geri alınamaz. Eski mesajlar uygun sunucu zamanı yoksa yeni işlem için varsayılan olarak elverişli sayılmaz.

### 4.3. Medya, çıkartma, sesli mesaj ve Anılar

Sohbet, Anılar, Profil ve kişisel çıkartma oluşturma aynı fotoğraf seçme/düzenleme dilini paylaşır; her bağlamın son eylemi ayrıdır. Fotoğrafı mesaj olarak gönderme veya Anılar’a kaydetme, profil resmi üretme ya da çıkartmaya dönüştürme ile aynı izin değildir. Kırpma, çizim, yazı ve çıkartma araçları kullanılabilir; normal fotoğrafın ayrı açıklaması görselin altındaki bir alan olarak tasarlanır. Açıklama bildirim önizlemesinden dışlanır. Profil ve çıkartma kare çıktı kullanır; profil adayı 192 × 192 ve en çok 40 KB olarak belgelenmiştir.

333 yerleşik Rex ve Teddy çizimi, karakter ve duygu raflarına ayrılır; arama ve son kullanılanlar tekrar bulmayı kolaylaştırır. Kişisel katalog, yerleşik kaynaklardan ayrıdır. Katalog düzeni ile sohbetten gönderme ayrı doğrulanır: eski Firestore kural kopyasında, yeni çıkartma alanlarının “izin yok” sonucu doğurduğu tekrarlandı; dar düzeltme yerel emülatörde denendi. Bu, güncel canlı kuralın veya iki gerçek cihazın davranışını tek başına kanıtlamaz. Hazır ve kişisel çıkartmayı her iki yönde açma ve eşleşme dışında okuyamama kabul senaryolarıdır.

Ses kaydı, beş dakikaya kadar kayıt, durdurma, süre gösterimi, ön dinleme, silme ve gönderme/kaydetme adımlarından oluşur. Sohbet mesajı ile Anı kartı aynı deneyim dilini paylaşır, ancak veri kaydı ve son eylem ayrıdır. İzin reddi, çok kısa/boş kayıt, bağlantı kaybı, arka plana geçme ve ikinci cihazda oynatma ayrı sınanmalıdır. Bir ses dosyasının üretilebilmesi, diğer cihazda oynatılabildiği anlamına gelmez.

Kayıt biçimi doğrulaması yalnız dosya uzantısına dayanmaz: boş, aşırı büyük veya desteklenmeyen yükün ilerlememesi gerekir. İstemci bir önizlemeyi yerelde gösterebilir ancak asıl içerik ancak paylaşım yazımı tamamlandıktan sonra ikinci hesapta görülür. Yazma reddi, ağ kesintisi veya kota hatasında gönderim işareti başarı varsaymamalıdır. Görsel çıktı kullanıldığı bağlamın sınırlamalarına uyar; profil resmi üretmek ile kişisel çıkartmayı başka sohbete açmak birbirinden farklı yetki kararlarıdır.

Anılar; tarih, not ve uygun medya bilgisine sahiptir. Tamamlanmış görev bir anıya dönüştürülebilir; ortak görev tamamlaması iki onayla ayrı izlenir. Kaynakta yer alan senaryolar, mevcut Store paketine otomatik atfedilmez.

### 4.4. Profil, konum rızası ve hesap yaşam döngüsü

Kullanıcı kendi adını ve fotoğrafını düzenler ya da Rex/Teddy seçer. Partnerin gerçek profil adı ve resmi izinli yüzeylerde kullanılır; yerel takma ad varsa yalnız bu cihazdaki ad etiketi değişir. Fotoğraf ve sunucudaki ad değişmez. Kimlik/sahiplik hesap kimliğinden gelir; görünen isim veya karakter erişim hakkı değildir. Ayrılma veya engelleme partner erişimini kesmelidir. Fotoğrafı değiştirme, eski kopyanın cihaz ekranından, önbellekten veya önceden alınmış görüntülerden otomatik geri çekilmesi değildir.

Konum paylaşımı isteğe bağlıdır. Ön plan ve arka plan izinlerini aynı kabul etmeyen bir tasarım kullanılır. Sistem izinleri, uygulama rızası, rıza sürümü ve son ölçümün tazeliği farklı durumlar olarak sunulur. İki harita düğmesi kendi ve partner konumuna ayrı odaklanmalıdır; eski ölçüm “eski konum” olarak gösterilir. Harita alt menünün üstüne kadar uzatılırken işletim sistemi harita atfı korunur. Paylaşım durdurulunca eski bir geri çağrı yükleyerek rızayı geri açmamalıdır. Bu noktalar cihaz-GPS ve ağ kesintisi senaryosuyla sınanır; geçmiş rota ya da canlı takip vaadi yoktur.

Raporlama, engelleme ve ayrılma sohbet işlevlerinden ayrı güvenlik katmanlarıdır. Rapor kuyruğu olağan istemciye açılmaz. Rıza açma, yeni bir ölçüm izni oluşturur. Yarış durumunda bir arka plan görevi daha önce aldığı ölçümü geç yollayabilir. Bu yüzden kapatma yalnız arayüzde düğmenin griye dönmesi değildir: eski rıza bağlamının yeni bir sunucu yazısı üretmemesi gerekir. Ağ yokken sunucu kaldırmasının gerçekleştiği kesinleşmeden uygulamanın bunu bildirmemesi önemlidir.

Hesap silme ile “Benden sil” aynı işlem değildir; yedekler, eski cihazdaki kopya, sağlayıcı günlükleri ve karşı kullanıcının kendi içeriği için mutlak silme iddiası yapılmaz. Firestore erişim kuralları uçtan uca şifreleme değildir. Sistem işlevleri ve izin gerekçeleri gizlilik beyanına yansıtılmalıdır.

### 4.5. Bildirim sesi, önizleme rızası ve pilot sınırı

Uygulama arka plandayken teslim zinciri, cihaz kaydı, Firestore iş talebi, kısıtlı relay, Expo ve APNs’den geçer. Varsayılan metin geneldir. Bildirim sesini kapatma, sistem varsayılanı ve 13 özgün ses, cihaz seçeneğidir. Sistemin Sesler izni, sessiz mod ve Odak ayarları uygulama seçimini geçersiz kılabilir. Menüde bir WAV dosyasını dinlemek, kilitli cihazda aynı sesle uzaktan bildirim ulaştığını kanıtlamaz.

Metin önizlemesi varsayılan kapalıdır ve alıcı cihazında açık rıza gerektirir. Uygulama tercihi, alıcının canlı kayıt izni, relay kapsamı ve sistem “Önizlemeleri Göster” ayarı farklı katmanlardır. Önizleme açıldığında yalnız uygun kısa düz metin işlenir. Kuyruğa içerik kopyalanmaz; yetkili relay yalnız ilgili, izinli düz metni gönderim sırasında alır ve sınırlar. Fotoğraf, açıklama, ses, çıkartma, silinen veya tek görünümlük içerik varsayılan genel uyarı yolunda kalır. Kilit ekranında hangi içeriğin gösterileceğine iOS karar verir; uygulama, teslim edilmiş bildirimi geriye dönük çekemez.

Önizleme yolunda, onayın olaydan önce verilmesi ile ayarın sonradan açılması eşdeğer değildir. Telefon değiştirme, yeniden oturum, engelleme, eşleşme iptali, izin geri alma ve geç kalan bildirim işi test edilmeden eski onayın yanlış cihaza taşınmadığı varsayılmaz. Bir sağlayıcının isteği kabul etmesi, cihazın bildirim gösterdiği veya iOS’un metni kilitli ekranda açtığı anlamına gelmez. Cihaz gözleminde bildirim ulaştı ve “Yeni mesajın var” mesajı göründü; uygulama önizleme anahtarı açıktı. Bu gözlem **temel push teslimi ile gerçek metin önizlemesini ayırır**. Pilot izni tek bir test çiftiyle sınırlandırılmıştı; canlı pilotta yeni düz metin önizlemesinin telefonda çalıştığı henüz doğrulanmadı. “Fotoğraf gönderdi”, “Sesli mesaj gönderdi” ve “Çıkartma gönderdi” etiketleri için medya baytı veya açıklama eklemeyen yerel aday ve canlı kuyruk doğrulandı; fiziksel teslim ayrı kanıttır. Bu paragraftaki tarihsel sonuç yeni mağaza sürümündeki canlı bildirimlerin kapsamını tek başına belirlemez.

### 4.6. Tek görünümlük fotoğraf: yayına dahil olmayan tasarım

QA’da 15 sn, 30 sn, 1 dk, 1 dk 30 sn ve 2 dk seçenekleri, gönderimden başlayan süreyle ilişkilendirilir. Alıcı bir kez açar; tekrar açma ve süre dolunca erişim kısıtlanır. Süresi dolmuş veri için erişim kesilmesi ile fiziksel baytların depodan kaldırılması ayrı kanıtlardır. İkincisi için yeniden deneme, sayfalama, eşleşme/hesap kapanma olayları ve izlenebilir temizleme yolu gerekir. Kaynakta korumalı görünüm veya ekran kaydı tepkisi bulunması, başka bir kamerayla görüntünün alınamayacağını veya iOS’ta mutlak ekran görüntüsü engeli bulunduğunu göstermez. Bu özellik ve koruma, derleme 12 mağaza adayında kapalıdır. Normal fotoğraf akışıyla karıştırılmaz.

## 5. Yerelleştirme ve iOS üretimi

Dil kapsamı Türkçe, İngilizce, Almanca, Fransızca, Rusça, Arapça, İtalyanca ve İspanyolca olarak genişletildi. Arayüz sözlükleri, iOS izin gerekçeleri, mağaza ürün sayfası ve push bildirimi dili ayrı doğrulanır. Bir dilin Ayarlar’da listelenmesi, bütün ekran ve izin metinlerinin o dilde olduğu anlamına gelmez. Kullanıcı mesajı otomatik çevrilmez. Sağdan sola yerleşim, erişilebilirlik etiketleri, uzun dizeler ve yerel tarih biçimleri fiziksel kabul listesine dahildir.

Uygulama kimliği `com.sanlibrk.bizbize`, kaynak adayında `0.1.3` ve build `12`; iPad desteği yapılandırmada açık. Native arşiv, izin metinleri, mikrofon/kamera/galeri gerekçeleri, özel ses varlıkları, gizlilik manifesti ve üretim push yetkisi bir arada incelenir. İzin gerekçelerinin kaynakta olması, iPhone’da izin ekranı ve arka plan işlevinin çalıştığı anlamına gelmez. İmzasız arşiv iPhone kurulumu değildir; kayıtlı cihaz IPA’sı, App Store’a kabul edilen dağıtım arşivi değildir.

## 6. Test yöntemi ve gözlenen sonuçlar

| Kanıt düzeyi | Gözlenen örnek | Sınır |
|---|---|---|
| Statik ve yerel | Kaynak kontrolünde TypeScript/lint ve yerel iş kuralları; ilgili testte emülatör gerektiren sınamalar ayrıca işaretlenir. | Başarılı derleme, üretim servisine erişim veya son kullanıcı başarısı değildir. |
| Kural emülatörü | Aktif çift, doğrulanmamış/üçüncü hesap, medya şeması, rıza ve sınırlı erişim için ayrı senaryolar. | Üretimdeki tam kural sürümü, cihaz push yetkisi ve bütün indekslerin dağıtımı doğrulanmaz. |
| Native CI | 50465549352, kaynak kontrolü, Expo prebuild ve imzasız iOS arşiv üretimini başarıyla tamamladı. | Arşiv, kendi başına imza veya gerçek cihaz kabulü değildir. |
| İmzalı paket | Kayıtlı iPhone için ayrı test paketi hazırlanıp paylaşıldı. Önceki 0.1.2 test paketinin USB yükseltmesi kullanıcı çıktısıyla tamamlandı. | Eski paketin kurulum başarısı, yeni paketin bütün akışlarının geçtiğini kanıtlamaz. |
| Fiziksel gözlem | Önceki pakette klavye kapanması, çıkartma izin hatası ve kamera düğmesinin saat alanına taşması bildirildi. Son fiziksel gözlemde genel bildirim görüldü, düz metin görünmedi; gözlemin kesin build kimliği raporda bağımsız olarak doğrulanmadı. | Sorun raporu, son kaynak değişikliğinin hâlâ aynı biçimde başarısız olduğunu tek başına kanıtlamaz. |
| Yayın | Türkiye mağazasında 0.1.2 son doğrulanan sürümdür. | 0.1.3 (12) için Apple yükleme, inceleme veya yayın sonucu yoktur. |

Yerel kaynak testleri ile imzalı dağıtım aynı rapor satırı değildir. Teknik regresyon kaydındaki 113 başarılı ve 25 atlanan uygulama testi ile 101 başarılı yayın testi, statik ve yerel otomasyon tabanını gösterir. Atlanan senaryoları başarı saymayın; emülatör ve gerçek cihazda yürütülen akışları kendi ortamlarıyla belgeleyin. Bir yerel native paketleme denemesi disk alanı hatasıyla kesildi; bu, daha sonra ayrı ortamda başarıyla üretilen Xcode arşivinden ayrıdır. İki ayrı kayıtlı fiziksel cihazda kamera, mikrofon, APNs, GPS, klavye hareketi, izin, arka plan/ekran kilidi ve çift üyeliği koşulları aranır. Test kaydı cihaz, işletim sistemi, paket/commit, hesap rolü, ağ, ayar, beklenen ve gözlenen davranışı ayırır. Dijital örnek ekran, sentetik test hesabı ve gerçek kullanıcı kaydı birbirine karıştırılmaz.

## 7. App Store hazırlığı ve başvuru kronolojisi

### 7.1. Tarihsel başvurular: 0.1.0 ve Build 7

Arşivlenen iOS ilk profilinde 2 numaralı paket ilk incelemeye alındı. 4 numaralı paket teknik işlemde imza sorunu yaşadı; native Xcode ve Apple Distribution imzasıyla hazırlanan 5 numara işleme ve inceleme sırasına geçti. 6 numaralı imzasız arşiv teslim kanıtı değil; 7 numaralı yerel aday da bağımsız bir kaynak kesitiydi. Erken çalışma iPhone odaklıydı. Simülatör çekimlerinde örnek Türkçe sohbet gövdesi değişmeden Türkçe, İngilizce ve Almanca arayüzler görüntülendi; bu, kullanıcı mesajı çevirisi değil arayüz yerelleştirmesidir. İlk çekim girişimlerinde yanlış simülatör seçimi, iş zaman sınırı ve çıktı yolu sorunları görüldü. Gezinti ile yakalama adımlarının ayrılması ve görüntünün her dil geçişinde kaydedilmesi, sonraki çekim çalışmasının temel tasarım kararıydı. İlk başvurudaki üç dil ve fotoğrafsız Anılar, güncel adayın işlev tanımı değildir. Önceki rapor ve görseller tarihsel kanıt olarak tutulur, yeni arayüz fotoğrafı olarak etiketlenmez.

### 7.2. 0.1.2 mağaza sürümü ve cihazdan gelen sorunlar

Build 11’e ait kaynak ve işlem kaydı [sürüm notunda](../releases/BIZBIZE_0_1_2_BUILD_11.md) tarihsel olarak belgelenmiştir. İlk imzalı iPhone testinin USB güncellemesi başarıyla tamamlandı; ardından klavye, çıkartma gönderimi, kategori bulunabilirliği, kamera kapatma ve bildirim önizlemesi hakkında gerçek cihazdan geribildirim alındı. Bu olay, yüklemenin gerçekleşmesi ile işlevlerin kabul edilmesi arasındaki farkı doğrudan gösterir. Geri bildirimdeki özel fotoğraflar, isimler, konumlar ve konuşmalar bu rapora alınmamıştır.

### 7.3. 0.1.3 (12): Depo, arşiv ve imzalı telefon paketi

Yayımlanan mobil derlemenin izlenebilir ürün kaynağı [c155572](https://github.com/sanlibrk/BizBize-Hasbihal-Mobil-Uygulama/tree/c1555729d67f2c82b35deb6876ac4ba17f8f355f). Bu kaynakla iki kayıtlı iPhone’da denenen cihaz paketi ve Apple’a sunulan dağıtım paketi farklı imzalı çıktılardır. Apple incelemesini takiben 0.1.3 iPhone ve iPad için Türkiye mağazasında doğrulandı. [6f53045](https://github.com/sanlibrk/BizBize-Hasbihal-Mobil-Uygulama/commit/6f53045) ve eski CI arşivi tarihsel adaydır; bu yayınla eş tutulmaz. Tek görünümlük fotoğraf yayımlanan mobil sürümün kapsamına alınmadı. Diğer QA kesitleri, kendi tarihleri ve doğrulama ortamlarıyla okunmalıdır.

### 7.4. Görsel, metin ve gizlilik kapıları

Mobil mağaza kaydında iki iPhone boyutu ve bir iPad boyutu için toplam 21 Türkçe ekran görüntüsü doğrulandı. Sekiz dilde açıklama kaydedildi; bu sayı her dilde ayrı ekran görseli yayımlandığı anlamına gelmez. Görsel seti sohbet ve medya, çıkartma, konum, anı, görev ve profil gibi ayırt edilebilir akışları örnek verilerle gösterir. Özel fotoğraf, kimlik bilgisi, konum ve gerçek konuşma yayımlanmaz. Apple Silicon Mac Catalyst için yedi ayrı Türkçe ekran ve sekiz dilde açıklama doğrulandı. İmzalı 0.1.3 (14) Apple incelemesine gönderildi; onay sonrası otomatik yayın seçili. Bu kesitte Mac mağaza yayını doğrulanmamıştır.

## 8. Sınırlılıklar ve sonraki revizyonlar

Projenin teknik riski artık yalnız derleme başarısı değildir. Paket, sunucu kuralları, canlı relay, cihaz kaydı ve denetlenen mağaza metni aynı işlev sözleşmesini taşımalıdır. Bir katmanın eksik olduğu her işlev için mağaza iddiası ve ekran görüntüsü çıkarılabilir. Düz metin önizlemesi için yeni bir sentetik mesajla kilitli/kilidi açık iPhone, rıza açık/kapalı, genel uyarı, seçilmiş ses ve ayrı ikinci cihaz gözlenmelidir. Tür etiketleri bu akışa ancak gizlilik, pilot erişimi ve fiziksel sonuç beraber doğrulanınca eklenir.

Kamera ve ses izinlerinin her iki cihazda ilk istemi, klavye hareketinin zamanlaması, harita düğmelerinin hedefi ve izin iptali, çevrimiçi ve okundu durumunun görünürlüğü, eski alıntı penceresi ve anı/görev dönüşümü en değerli kabul senaryolarıdır. Ücretsiz planda kalmak ürün hedefidir; kota dolma varsayımları, yük/pil testi, veri saklama ve operatör yanıt süresi ayrı ölçülmediği için hizmet seviyesi taahhüdü oluşturmaz.

## Sonuç

BizBize Hasbihal, iki kişilik erişim modelini sohbet, görev, medya, tarihli Anılar ve isteğe bağlı konum etrafında tasarlayan bir mobil mühendislik vakasıdır. Güncel iş, ana mimariyi koruyup daha geniş mobil yetenekleri ve rıza sınırlarını bir araya getirir. Doğrulanmış 0.1.3 mobil mağaza kaydı, 0.1.3 (12) imzalı iPhone test paketi ve QA çalışmalarının ayrı belgelenmesi; kodun bir özelliği tanımlamasıyla kullanıcının onu gerçek cihazda görebilmesi arasındaki farkı görünür kılar. Bu ayrım, raporun ve mağaza tanıtımının temel doğruluk ölçütüdür.

## Kaynaklar ve tekrarlanabilirlik

1. [Yayımlanan iOS/iPadOS kaynak ağacı](https://github.com/sanlibrk/BizBize-Hasbihal-Mobil-Uygulama/tree/c1555729d67f2c82b35deb6876ac4ba17f8f355f); tarihsel olarak [ilk aday kaynak kesiti](https://github.com/sanlibrk/BizBize-Hasbihal-Mobil-Uygulama/commit/6f53045), [native arşiv işi](https://github.com/sanlibrk/BizBize-Hasbihal-Mobil-Uygulama/actions/runs/50465549352) ve [fiziksel kabul listesi](https://github.com/sanlibrk/BizBize-Hasbihal-Mobil-Uygulama/blob/6f53045/docs/app-store-0.1.3/physical-release-checklist.md).
2. [Sohbet işlemleri QA dalı](https://github.com/sanlibrk/BizBize-Hasbihal-Mobil-Uygulama/tree/qa/chat-actions-1219), [iOS yayın günlüğü](../SPARK_IOS_STATUS.md) ve [0.1.2 (11) kaydı](../releases/BIZBIZE_0_1_2_BUILD_11.md).
3. [Sürüm ve kaynak erişim rehberi](../VERSIONS.md), [mühendislik vaka çalışması](../CASE_STUDY.md) ve [iPhone test rehberi](../../IPHONE_TEST.md).
4. Firebase: [Firestore kuralları](https://firebase.google.com/docs/firestore/security/rules-conditions), [kotalar](https://firebase.google.com/docs/firestore/quotas), [gizlilik](https://firebase.google.com/support/privacy).
5. Expo: [Continuous Native Generation](https://docs.expo.dev/workflow/continuous-native-generation/), [push gönderim biçimi](https://docs.expo.dev/push-notifications/sending-notifications/), [Apple gizlilik manifestleri](https://docs.expo.dev/guides/apple-privacy/).
6. Apple: [inceleme ilkeleri](https://developer.apple.com/app-store/review/guidelines/), [ekran görüntüsü gereksinimleri](https://developer.apple.com/help/app-store-connect/reference/app-information/screenshot-specifications/), [başvuru durumları](https://developer.apple.com/help/app-store-connect/reference/app-information/app-and-submission-statuses/).

## Ek A. Tasarım kararlarının karşılaştırmalı gerekçesi

| Karar | Alternatif | Kazanım ve maliyet |
|---|---|---|
| Davetle kapalı çift | Kamusal profil ve kişi keşfi | Veri görünürlüğü daralır; süre, iptal, yeniden eşleşme ve hata deneyimi eklenir. |
| Bağlama göre küçültülmüş medya | Ham kamera çıktısı ve ayrı açık dosya hizmeti | Veri miktarı azalır, izinler daralır; kalite, belge boyu ve okuma maliyeti yönetilir. |
| Bir son konum | Sürekli konum geçmişi | Daha az paylaşılan veri; geçmiş rota ve anlık takip iddiası yoktur. |
| Genel bildirim varsayılanı | Her bildirimde sohbet metni | Kilit ekranında daha az bilgi. Açık rızada bile sağlayıcı ve sistem ayarı koşulları sürer. |
| Yönetilen Firebase | Bağımsız API ve işletilen PostgreSQL | Daha az işletim bileşeni; kurallar, belge kotaları ve canlı dağıtım sorumluluğu devam eder. |
| Cihaz kabulü ve mağaza ayrımı | Yerel CI’yı tek yayın kapısı saymak | Gerçek sorun açığa çıkar; test ortamı, test kullanıcısı ve süre maliyeti artar. |

## Ek B. Yeniden üretim ve kabul senaryoları

| Senaryo | Adımlar | Gerekli kanıt |
|---|---|---|
| T1 · Açılış/davet | Temiz kurulum ve eski eşleşmeli oturum; hatalı/geçerli kod ve çevrimdışı geri dönüş. | Yanlış yönlendirme yok; geçerli çift açılır; kısa başlangıç görseli erişimi bekletmez. |
| T2 · Klavye/çıkartma | Yazma alanına dokun, aşağı kaydır, paneli değiştir; hazır/kişisel çıkartmayı iki yönde gönder. | Metin görünür, ek şerit yok, içerik karşı tarafta açılır; kategori araması denenir. |
| T3 · Medya/Anılar | Kameradan ve galeriden fotoğraf; düzenle/açıklama ekle; iki bağlamda ses kaydet/dinlet; görevi anıya dönüştür. | Fiziksel izinler ve ikinci cihazda içerik; mükerrer anı yok. |
| T4 · Durum/kimlik | İzin aç/kapat; tek, gri çift ve mavi çift tik; profil fotoğrafı, cihaz içi takma ad ve eski alıntıya git. | Alıcı olayları ve tercih ayrı gözlenir; takma ad karşı tarafa yayılmaz. |
| T5 · Konum/hesap | Her iki harita düğmesini, eski ölçümü, rıza kesme, engelleme ve hesap silmeyi ayrı dene. | Harita doğru hedefi gösterir; yetki iptali korunur; yanlış kapsamda silme vaadi yoktur. |
| T6 · Push | Cihaz kilitli/açık; sessiz, varsayılan ve özgün ses; önizleme kapalı/açık; düz metin ile medya. | Bildirim görünümü ve sesi fiziksel kayıtta; özel metin ve belirteçler kayıt dışında. |
| T7 · Yayın | İki iPhone boyutu ve iPad çekimleri, sekiz dil, izinler ve gizlilik alanlarını kontrol et. | Görseller ve tanıtım tam sürümle uyumlu; yayımlanmayan seçenekler görünmez. |

Her kayıtta tarih, kaynak SHA, paket, cihaz/OS, hesap rolü, ortam, adımlar, beklenen ve gözlenen sonuç tutulur. Hazırlıkta ayrı sentetik hesaplar, örnek dünya veya emülatör kullanılmalıdır. Bir senaryo atlandıysa “geçti” sayılmaz.

## Ek C. Yayın aşamalarının kabul kapıları

| Aşama | Tamamlanma kanıtı | Çıkarılamayacak sonuç |
|---|---|---|
| Kaynak dondurma | SHA, paket kimliği, semantik sürüm, derleme ve bayrak eşlemesi | İmza veya cihaz onayı değildir. |
| İmzalı cihaz paketi | Kurulabilir IPA ve cihaz profili; ürün giriş, izin ve işlev kontrolü ayrı | Apple dağıtım imzası veya inceleme değildir. |
| Mağaza arşivi | Üretim yetkileri, imza, manifest ve gerçek görsel/metin kapsamı | Apple’ın paketi aldığı anlamına gelmez. |
| Yükleme ve işleme | App Store Connect’te doğru sürüm ve doğru build’in seçilebilmesi | İnceleme gönderilmiş değildir. |
| İncelemeye gönderim | Gönderim sonucu ve güncel bekleme durumu | Onay ya da indirilebilir yayın değildir. |
| Onay ve yayın | Sürüm durumu, bölge ve mağaza sayfasında fiilî kontrol | Fiziksel cihaz veya ölçek açısından bağımsız kabul yerine geçmez. |
