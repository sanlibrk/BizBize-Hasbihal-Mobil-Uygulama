<div align="center">

<img src="assets/icon.png" alt="Biz Bize uygulama simgesi" width="96" />

# BizBize Hasbihal

**İkinize özel sohbet, görevler, tarihli anılar ve isteğe bağlı konum paylaşımı.**

iPhone ve iPad · 0.1.3 (12) · Apple Silicon Mac · 0.1.3 (14) incelemede

**Proje sahibi ve geliştirici: Burak Şanlı**

[![Doğrulama](https://github.com/sanlibrk/BizBize-Hasbihal-Mobil-Uygulama/actions/workflows/validate.yml/badge.svg?branch=main)](https://github.com/sanlibrk/BizBize-Hasbihal-Mobil-Uygulama/actions/workflows/validate.yml)
[![Lisans: MIT](https://img.shields.io/badge/Lisans-MIT-527A72)](LICENSE)

<p>
  <a href="docs/academic/BizBize_Sinif_Sunumu.pdf"><img src="docs/academic/sunum-rozeti.svg" width="252" alt="15 slaytlık ana sunumu aç" /></a>
  <a href="docs/academic/BizBize_Akademik_Rapor.pdf"><img src="docs/academic/rapor-rozeti.svg" width="252" alt="Teknik vaka raporu PDF dosyasını aç" /></a>
</p>

[Konuşma metni PDF](docs/academic/BizBize_Konusma_Metni.pdf) · [Slayt numaralı notlar](docs/academic/BIZBIZE_KONUSMACI_NOTLARI.md) · [Yayın günlüğü](docs/SPARK_IOS_STATUS.md)

**Teknik soru-cevap rehberi (109 soru):** [PDF](docs/academic/BizBize_Teknik_Soru_Cevap.pdf) · [GitHub’da oku](docs/academic/BIZBIZE_TEKNIK_SORU_CEVAP.md)

</div>

## Android · Windows emülatöründe önizleme

**iOS 0.1.3 (12) kaynaklı Android aday dalı:** [Kaynak ve ayrıntılı Windows kurulum kılavuzu](https://github.com/sanlibrk/BizBize-Hasbihal-Mobil-Uygulama/blob/android/b12-parity/ANDROID.md) · [Doğrulanan Android önizleme APK’sı](https://github.com/sanlibrk/BizBize-Hasbihal-Mobil-Uygulama/actions/runs/51750160236/artifacts/17834469318) · [Emülatör testi](https://github.com/sanlibrk/BizBize-Hasbihal-Mobil-Uygulama/actions/runs/51750160236).

React Native / Expo ortak arayüzü, Android kamera, mikrofon, fotoğraf düzenleyicisi ve harita uyarlamaları ayrı dalda korunur. **Ders gösterimi için örnek dünya:** Android API 36 emülatöründe açılış, klavye, örnek metin gönderimi, çıkartma, Anılar ve harita testleri geçti. **Yerel Firebase doğrulaması:** [Gerçek Android iki hesaplı medya testi başarılı](https://github.com/sanlibrk/BizBize-Hasbihal-Mobil-Uygulama/actions/runs/51760241900). Sentetik kayıtlarla gerçek oturum açma, metin ve AAC ses gönderimi/partner okuması, kamera, yerel 1:1 fotoğraf kırpma ve gönderme, tam ekran fotoğrafı galeriye kaydetme, Anılar ve gönderen yetki kontrolü geçti. Bu, canlı Firebase hesabı, FCM uzaktan bildirimleri ya da fiziksel cihaz akıcılığının doğrulanması değildir; onlar mağaza yayımlanmadan önce ayrı test edilmelidir. Bu paket Apple veya canlı veritabanı ayarlarını değiştirmez; Google Play dağıtım paketi değildir.

Windows PowerShell, Android Studio emülatörü açıkken:

```powershell
git -c http.version=HTTP/1.1 clone --depth 1 --single-branch --branch android/b12-parity https://github.com/sanlibrk/BizBize-Hasbihal-Mobil-Uygulama.git BizBize-Android
cd BizBize-Android
npm ci
npm run android:demo
```

## Yayın durumu · 0.1.3

**Güncel iPhone/iPad sürümü:** 0.1.3 (12), [Türkiye App Store’da yayında](https://apps.apple.com/tr/app/bizbize-hasbihal/id6843872472). İki iPhone’da denenen sürümün kaynak çizgisinden ayrı bir App Store paketi üretildi. Bu depo iki ayrı mimariyi de belgelediğinden, ana daldaki PostgreSQL davranışları iOS paketinin özelliği gibi okunmamalı.

[**Ana sunum · 15 slayt (PDF)**](docs/academic/BizBize_Sinif_Sunumu.pdf) · [**0.1.3 (12) sürüm kapsamı ve test kanıtı**](docs/releases/BIZBIZE_0_1_3_BUILD_12.md) · [**Yayımlanan mobil kaynağı `c155572`**](https://github.com/sanlibrk/BizBize-Hasbihal-Mobil-Uygulama/tree/c1555729d67f2c82b35deb6876ac4ba17f8f355f) · [**Önceki Build 11 kaydı**](docs/releases/BIZBIZE_0_1_2_BUILD_11.md)

| Dağıtım | Sürüm / derleme | Durum (22 Aralık 2026) |
|---|---|---|
| iPhone / iPad | 0.1.3 (12) | Türkiye App Store’da yayında; iki iPhone’da kullanıcı kabulü. |
| Apple Silicon Mac | 0.1.3 (14) | Apple incelemesine gönderildi; onay sonrası otomatik yayın seçili. Henüz Mac mağazasında yayımlanmadı. |

**Mac doğrulaması:** Aynı mobil ürün kaynağına dayanan Mac Catalyst uyarlaması, ARM64 derleme ve [7 native arayüz kontrolü](https://github.com/sanlibrk/BizBize-Hasbihal-Mobil-Uygulama/actions/runs/50974300455) ile sınandı. İmzalı Mac paketi Apple tarafından işlendi; 22 Aralık'ta incelemeye alındı. [Mac kaynak ve doğrulama kaydı](https://github.com/sanlibrk/BizBize-Hasbihal-Mobil-Uygulama/tree/5fb0542688518c36685c5d5999a16f76ad11fd5c) · [Mac yayın dosyası](docs/releases/BIZBIZE_0_1_3_MAC_BUILD_14.md).

Mağaza için iki iPhone boyutu ve iPad’de 21, Mac’te 7 ayrı Türkçe örnek ekran hazırlandı. Açıklamalar Türkçe, İngilizce, Almanca, Fransızca, Rusça, Arapça, İtalyanca ve İspanyolcadır.

| Alan | Yayımlanan mobil ürün / test kapsamı |
|---|---|
| **Sohbet** | Davet koduyla iki kişilik eşleşme, metin, arama, yanıt ve alıntıdan mesaja dönüş. Fotoğraf açıklaması ve sesli not; teslim/okundu işaretleri yapı profilinde açık, cihaz kabulü ayrı. |
| **Çıkartmalar** | 333 özgün Rex ve Teddy görseli; duygu ve karakter filtreleri, arama, son kullanılanlar ve kişisel koleksiyon. Gönderim kanıtı yerel test ile üretim arasında ayrılır. |
| **Konum** | İsteğe bağlı son konum; kendi konumuna ve partnerin konumuna ayrı odak; profil fotoğrafı ve adla harita işaretleri. Konum geçmişi veya sürekli takip vaadi yok. |
| **Anı Köşesi ve görevler** | Takvim, tarihli notlar, fotoğraf ve ses; partner görevi ve iki onaylı ortak görev; tamamlanan görevi anıya dönüştürme. |
| **Kişiselleştirme** | Paylaşılan profil adı/fotoğrafı, cihazda kalan takma ad, koyu mod, 11 hazır arka plan, galeri tercihi ve sekiz dil seçeneği. |
| **Bildirimler** | Aç/kapat, sessiz veya iPhone varsayılanı ve 13 özgün ses; isteğe bağlı kısa metin önizlemesi. Metin önizlemesi isteğe bağlıdır; fotoğraf, ses ve çıkartma için tür etiketi kullanılır. Canlı kuyruk doğrulaması ile cihaz teslimi farklı kanıtlardır. |

### Build 12: ayrıntılı ürün akışı

1. **Başlangıç:** Örnek dünya gerçek kullanıcı verisiyle karışmaz. Hesap ve davet kodu iki kişilik alanı açar. Açılış görünümü ile eşleşme kontrolü ayrıdır; Rex/Teddy görünümü hazır olana kadar gösterilir, davet kodu oluşturma ve girme akışı korunur.
2. **Sohbet:** Mesaj alanı klavyeyle hareket edecek şekilde tasarlanır; boşken mikrofon, yazarken Gönder. Arama ve görevler başlıktadır. Alıntıya dokunmak asıl mesaja götürür. Tek tik gönderim, gri çift tik teslim, mavi çift tik okundu kaydını hedefler; durum paylaşımı ve ikinci cihaz sürümü önemlidir.
3. **Fotoğraf, çıkartma ve ses:** Kamera/galeriden seçilen fotoğraf kırpılabilir, yazı/çizim/çıkartma eklenebilir ve açıklamayla gönderilebilir. Kişisel çıkartma, profil ve Anılar aynı düzenleyici dilini izler. Ses önizlemesinde dinle, sil, gönder/kaydet. Açılış, klavye, izinler ve çift yönlü medya teslimi fiziksel kabul kapsamındadır.
4. **Konum, görev ve anılar:** İzinli son konum, paylaşımı durdurma ve iki ayrı harita odağı. Görev listesi sohbeti kaplamadan açılır; ortak görev iki onayla tamamlanır. Anılar tarih, not, fotoğraf ve sesle takvimden bulunabilir.
5. **Profil ve bildirim:** Profil adı ve fotoğrafı eşleşilen kişiye görünür; takma ad sadece o cihazdadır. Çevrimiçi, son görülme ve okundu gösterimi tercihlerinize bağlıdır. Önizleme varsayılan olarak kapalıdır; kısa düz metnin görünmesi uygulama tercihi, servis kapsamı ve iOS ayarına bağlıdır.
6. **Mesaj işlemleri ve kapsam:** İlk 15 dakikada kendi mesajını düzenleme ve herkesten silme etkin; benden sil yereldir. Normal fotoğraf gönderimi ve 5 dakikaya kadar ses kaydı desteklenir. Tek görünümlük fotoğraf güvenlik ve ücretsiz altyapı sınırları nedeniyle bu dağıtımda kapalıdır.

### Ders dosyaları

[15 slaytlık ana sunum PDF](docs/academic/BizBize_Sinif_Sunumu.pdf), gerçek arayüz görselleri ve iOS kaynak kodundan alıntılarla daveti, rıza iptalini, bildirim hattını ve Apple başvurusunu anlatır. [Teknik rapor PDF](docs/academic/BizBize_Akademik_Rapor.pdf) yöntem ve kanıtın sınırlarını ayrıntılandırır. [Sunumu webde aç](docs/academic/BizBize_Sinif_Sunumu.html) · [Akademik raporu metin olarak oku](docs/academic/BIZBIZE_AKADEMIK_RAPOR.md) · [Rapor Word](docs/academic/BizBize_Akademik_Rapor.docx) · [Konuşma metni PDF](docs/academic/BizBize_Konusma_Metni.pdf).

## Geliştirme ve mühendislik vaka çalışması

Bu bölüm, mağaza ve cihaz adayıyla karıştırılmaması gereken karşılaştırmalı geliştirme kaynaklarını anlatır. PostgreSQL ana dalındaki albüm, eşitleme ve iş kuralları iOS Spark paketine ait değildir.

Çalışmanın mühendislik odağı, aynı ürünün iki farklı backend yaklaşımıyla uygulanmasıdır: yönetilen kimlik/veri servisleriyle kurulan **Firebase sürümü** ve kimlikten veri silmeye kadar iş kurallarını uygulamanın üstlendiği **Fastify + PostgreSQL sürümü**. İki yaklaşımın kaynak kodu, güven sınırları, tutarlılık mekanizmaları ve işletim sorumlulukları birlikte incelenebilir.

Bu depo kişisel bir mühendislik vaka çalışmasıdır. Raporlar problem, yöntem, uygulama, doğrulama ve sınırlılıklar düzeninde hazırlanmıştır.

## Kaynak hatları ve yayın profili

| | PostgreSQL vaka çalışması | Tarihsel Firebase uygulaması |
|---|---|---|
| Kaynak | **Bu deponun `main` dalı** | [Firebase arşiv dalı](https://github.com/sanlibrk/BizBize-Hasbihal-Mobil-Uygulama/tree/archive/firebase) |
| Durum | **Ana daldaki ayrı mühendislik uygulaması** | Tarihsel uygulama; inceleme ve karşılaştırma için korunur |
| Backend | Fastify 5, Node.js, PostgreSQL 17 | Authentication, Firestore, callable Functions v2, Storage |
| Ayrıntılı inceleme | [Kendi backend sürümü](docs/BACKEND_EDITION.md) | [Firebase sürümü](docs/FIREBASE_EDITION.md) |
| Kurulum | [Güncel kurulum](docs/BACKEND_SETUP.md) | [Arşivdeki Firebase kurulumu](https://github.com/sanlibrk/BizBize-Hasbihal-Mobil-Uygulama/blob/archive/firebase/docs/FIREBASE_SETUP.md) |

Tablodaki iki kaynak çizgisi aynı ürün alanını uygular. Güncel Spark iOS paketi, iki vaka çalışmasıyla karıştırılmadan aşağıda ayrıca gösterilir. Teknik davranışları birebir aynı değildir. Firebase sürümünde belge dinleyicileri ve bulutta SafeSearch; güncel sürümde HTTP sorgulama, sunucuda görüntü decode etme ve üretimde insan incelemesi kullanılır. [Karşılaştırmalı rapor](docs/CASE_STUDY.md) bu tercihlerin etkilerini açıklar.

**Önceki Firebase projesi silinmez.** Hesaplar ve içerikler iki backend arasında otomatik taşınmaz. Sürümleri ayrı çalışma klasörlerinde incelemek için [sürüm rehberini](docs/VERSIONS.md) kullanın.

## Mobil istemciler

| Platform | İstemci ve kaynak | Doğrulama / durum |
|---|---|---|
| Apple ve web | Mevcut Expo / React Native istemcisi. [Kurulum](docs/BACKEND_SETUP.md) · [iPhone kabul rehberi](IPHONE_TEST.md) | Mevcut iş akışı ve doğrulama kayıtları aşağıda korunur. |
| Android 7.0+ | Ayrı [Flutter istemcisi](android-flutter/README.md). Aktif Fastify/PostgreSQL API’sini kullanır; Firebase arşivine bağlanmaz. | 8 Flutter testi ve iki sentetik hesapla yerel API akışı doğrulandı. Deneme APK’sı yerel önizleme açar; gerçek hesaplar için doğrulanmış HTTPS API gerekir. [Google Play hazırlığı](android-flutter/docs/GOOGLE-PLAY.md) |

İstemci ayrımı, yukarıdaki iki backend mimarisine ek bir karşılaştırma kolu değildir. Android kodu `android-flutter/` altında ayrı derlenir, mevcut Expo ve Firebase kaynakları değişmez.

## iPhone, iPad ve Apple Silicon Mac yayın hattı · Firebase Spark

[0.1.3 (12) mağaza kaynağı](https://github.com/sanlibrk/BizBize-Hasbihal-Mobil-Uygulama/tree/c1555729d67f2c82b35deb6876ac4ba17f8f355f) önceki Spark çalışmasının devamıdır. Eşleşmeden sonra açılış **Sohbet**; sol sekme **Konum**, sağ sekme **Anılar**. Firebase Authentication ve Firestore çift alanını çalıştırır; bildirim aktarımı ayrıca Expo Push ve APNs’ye dayanır. Konum ve mesaj önizlemesi varsayılan olarak paylaşılmaz. [Build 12 yayın dosyası](docs/releases/BIZBIZE_0_1_3_BUILD_12.md) ile [tarih sıralı iOS yayın günlüğü](docs/SPARK_IOS_STATUS.md) doğrulanmış kapsamı ve açık testleri ayrı gösterir.

## Ürün kapsamı · PostgreSQL uygulaması

| Alan | Bu vaka çalışmasındaki davranış |
|---|---|
| Hesap ve oturum | E-posta/şifre, altı haneli doğrulama kodu, şifre yenileme; web’de HttpOnly çerez, native’de SecureStore |
| İki kişilik alan | 24 saat geçerli tek kullanımlık davet; üyelik sınırı API ve SQL kısıtlarıyla uygulanır |
| Mesajlar ve görevler | Ortak sohbet, görev gönderme/tamamlama ve görevi anıya bağlama |
| Fotoğraflı anılar | Fotoğraf, not, tarih, yer ve koordinat; albüm/haritada aynı kayıt |
| Konum rızası | Başlangıçta kapalı; ön plan ve arka plan izinleri ayrı; son ölçüm, eski ölçüm uyarısı ve paylaşımı durdurma |
| Güven ve içerik | Özel fotoğraf erişimi, bildirim, partner engelleme ve üretimde fotoğraf inceleme kuyruğu |
| Veri yaşam döngüsü | Şifre onaylı hesap silme; ortak alanın ilişkili verilerinin transaction içinde kaldırılması |
| Örnek dünya | Hesap ve backend gerektirmeyen, örnek veri olduğu belirtilen yerel ürün önizlemesi |

## Mimariye genel bakış

```mermaid
flowchart TB
    Product["Biz Bize · Expo / React Native istemcisi"]
    Product --> Current["Aktif uygulama · HTTP API"]
    Product -. "Tarihsel uygulama" .-> Firebase["Firebase SDK + callable Functions"]
    Product --> Spark["iOS ve iPadOS 0.1.3 (12) · Firebase Spark"]
    Product --> Mac["Apple Silicon Mac · Catalyst 0.1.3 (14) · İnceleme"]
    Mac --> Data
    Spark --> Data["Auth + Firestore · çift alanı, sohbet, görev ve anılar"]
    Data --> Relay["Bildirim kuyruğu ve izin denetimi"]
    Relay --> APNs["Expo Push / APNs"]
    Current --> Fastify["Fastify · kimlik ve iş kuralları"]
    Fastify --> Postgres[("PostgreSQL · ilişkiler, içerik ve posta kuyruğu")]
    Fastify --> Mail["SMTP · yerelde Mailpit"]
    Firebase --> Auth["Firebase Authentication"]
    Firebase --> Firestore["Firestore · belge dinleyicileri"]
    Firebase --> Storage["Storage + bulutta Vision SafeSearch"]
```

Diyagram ana daldaki alternatif backend’i, tarihsel Firebase uygulamasını ve ayrı Spark iOS yayın profilini gösterir; bir istemci aynı anda bu arka uçlara yazmaz. Ortak istemci temeli Expo SDK 58, React Native, React ve TypeScript’tir. Native harita ve izinli konum akışlarıyla birlikte web önizlemesi için Leaflet kullanılır.

| Kaynak | Sorumluluk |
|---|---|
| `src/app`, `src/screens` | Rotalar ve ürün ekranları |
| `src/lib/backend.ts`, `src/lib/auth.ts` | Güncel HTTP/oturum ve hesap istemcisi |
| `src/lib/api.ts`, `src/store.tsx` | Ortak veri, önbellek ve uygulama durumu |
| `src/lib/location.ts` | İzinli konum görevi ve paylaşım bağlamı |
| `server/src`, `server/migrations` | API, yetkilendirme, SQL şeması, posta ve yönetim işlemleri |
| `server/tests`, `tests`, `scripts` | Entegrasyon, iş kuralı ve tarayıcı doğrulamaları |
| `docs` | İki sürümün raporları, kurulum, güvenlik ve yayın belgeleri |

## Hızlı başlangıç

**Ana daldaki PostgreSQL vaka uygulaması** için Node.js 22.18+, npm ve çalışan Docker Desktop gerekir. Proje kökünde:

```powershell
npm ci
npm run backend:up
npm run web
```

| Adres | İşlev |
|---|---|
| http://localhost:8081 | Expo’nun web önizlemesi; terminalde gösterilen portu esas alın |
| http://localhost:3001/healthz | API sağlık kontrolü |
| **http://localhost:8025** | **Mailpit: yerel doğrulama ve şifre yenileme e-postaları** |

**Yerel kurulum Gmail’e e-posta göndermez.** Kayıt sonrasında kodu Mailpit’ten alın. `backend:up` API, PostgreSQL ve posta kutusunu başlatır; yerel sırları oluşturur ve API adresi yoksa `.env` dosyasına ekler. Mevcut farklı bir API adresini değiştirmez. İlk çalıştırma imaj indirme/derleme gerektirir.

İki kişilik akışı tek bilgisayarda normal ve gizli tarayıcı pencereleriyle deneyebilirsiniz: iki ayrı test hesabını doğrulayın, birinde davet oluşturun, diğerinde bu kodla eşleşin. `npm run backend:down` servisleri durdurur ve veritabanı volume’ünü korur. [Ayrıntılı kurulum ve sorun giderme](docs/BACKEND_SETUP.md).

## Doğrulama ve mühendislik kanıtı

[GitHub Actions](https://github.com/sanlibrk/BizBize-Hasbihal-Mobil-Uygulama/actions/workflows/validate.yml), gerçek PostgreSQL entegrasyonu, Docker/SMTP doğrulaması, iki oturumlu tarayıcı akışı, giriş ekranı regresyonu, TypeScript/lint ve web/iOS JS-varlık export kontrollerini çalıştırır. Kaynakta test bulunması ile belirli bir çalışmanın başarılı olması ayrı kanıtlardır; sonucu ilgili commit ile birlikte inceleyin.

```bash
npm run typecheck
npm run lint
npm test
npm run test:release
npm --prefix server run build
```

Backend entegrasyon testleri ayrıca ayrılmış test PostgreSQL’i gerektirir. [Test rehberi](TESTING.md), [değerlendirme yöntemi](docs/CASE_STUDY.md#değerlendirme-ve-kanıt-düzeyleri) ve [gerçek cihaz kabulü](IPHONE_TEST.md) ayrıntıları içerir. iOS export, imzalı uygulama veya Apple kabulü değildir.

## Bilinen sınırlar ve yayın durumu

Güncel sürüm ortak veriyi varsayılan Docker profilinde ön planda yaklaşık üç saniyede bir, ücretsiz sunucusuz pilot profilinde on beş saniyede bir sorgular. Pilot profilinde JPEG yüklemeleri 3 MiB ile sınırlanır. Mesaj/anı listeleri 200 kayıtla, fotoğraflar çift başına 500 ile sınırlıdır; eski kayıtlar için sayfalama arayüzü henüz yoktur. Fotoğrafların PostgreSQL `bytea` alanında tutulması ve ortak mutasyonların global kilitle sıralanması küçük MVP’ye yönelik tercihlerdir. Mesajlar uçtan uca şifreli değildir.

Kişisel, ücretsiz ve reklamsız ilk sürüm için [Vercel Hobby + Neon Free pilot rehberi](docs/FREE_PILOT_DEPLOY.md) ve ayrı sunucusuz giriş dosyası eklendi. Bu bir canlı dağıtım veya sınırsız ücretsiz hizmet beyanı değildir.

**Bu bölüm ana daldaki PostgreSQL sürümünü anlatır:** yerel geliştirme ve otomatik kontroller vardır, canlı dağıtımı doğrulanmış değildir. Ayrı Firebase Spark hattında son doğrulanan mağaza sürümü 0.1.2; 0.1.3 (12) ise iPhone test paketidir. Üretimde HTTPS, gerçek e-posta sağlayıcısı, yedekleme/geri yükleme, izleme ve insan moderasyonu yapılandırılmalıdır. Barındırma hizmetinin uygun HTTPS adresi kullanılabilir; bağımsız alan adı satın almak her pilot kurulum için zorunlu değildir. Ücretsiz kotalar ve öğrenci kredileri kalıcı ücretsiz hizmet garantisi vermez.

[Güvenlik modeli](docs/SECURITY.md) · [Bağımlılık taraması](docs/DEPENDENCY_AUDIT.md) · [Moderasyon](docs/MODERATION.md) · [Yayın kontrol listesi](docs/RELEASE_CHECKLIST.md)

## Planlanan geliştirme

- Genel bildirim ulaştı; kısa metin önizlemesinin canlı iPhone kabulü ve medya türü etiketlerinin dağıtımı açık.
- İki gerçek cihazla medya, teslim/okundu, profil ve klavye geçişini; iPhone/iPad için ayrı mağaza ekranlarını tamamla.
- Tek görünümlük fotoğraf ve uzak mesaj işlemlerini çekirdek sürüm dışında, ayrı test ve dağıtım koşullarıyla tut.

## Okuma yolları

- **Projeyi değerlendiren kişi:** [Mühendislik vaka çalışması](docs/CASE_STUDY.md) → [İki sürümün erişim rehberi](docs/VERSIONS.md).
- **Mimarileri inceleyen geliştirici:** [Firebase raporu](docs/FIREBASE_EDITION.md) ↔ [Kendi backend raporu](docs/BACKEND_EDITION.md).
- **Projeyi çalıştıran geliştirici:** [Kurulum](docs/BACKEND_SETUP.md) → [API](docs/API.md) → [Testler](TESTING.md).
- **Yayın hazırlığı:** [Gizlilik](docs/PRIVACY.md), [koşullar](docs/TERMS.md), [destek](docs/SUPPORT.md) ve [inceleme notları](docs/APP_REVIEW_NOTES.md).

[Dokümantasyon dizini](docs/README.md) · [Katkı rehberi](CONTRIBUTING.md) · [MIT lisansı](LICENSE)
