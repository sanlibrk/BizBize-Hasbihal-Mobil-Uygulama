# BizBize Hasbihal – Android 0.1.3 / Build 12

Bu Android dalı telefonda denenen iOS kaynak sürümü **c1555729d67f2c82b35deb6876ac4ba17f8f355f** temel alınarak hazırlanmıştır. Ayrı dal, Apple paketini veya canlı Firebase ayarlarını değiştirmez. React Native, Expo SDK 58 ve aynı ekranlar, temalar, dil kataloğu, çizimler, çıkartmalar, iş kuralları kullanılır. Android harita tabanı mevcut web sürümündeki OpenStreetMap verisini (https://www.openstreetmap.org/copyright) kullanır; ücretli Google Maps anahtarı gerekmez. Yalnız görünür harita karoları indirilir; kişisel işaret içerikleri React Native tarafında kalır.

## Windows / VS Code – doğrudan Android emülatöründe

Android Studio (SDK ve Android Virtual Device), Node.js 22.18+ ile JDK 21 gereklidir. Android Studio Device Manager'dan emülatörü başlatın ve ana ekranın açılmasını bekleyin. VS Code PowerShell terminali:

```powershell
git -c http.version=HTTP/1.1 clone --depth 1 --single-branch --branch android/b12-parity https://github.com/sanlibrk/BizBize-Hasbihal-Mobil-Uygulama.git BizBize-Android
cd BizBize-Android
npm ci
npm run android:demo
```

Uygulama Android'in kendi APK'sı olarak derlenip emülatöre yüklenir. Açılışta **Örnek dünyayı keşfet** seçeneği, kişisel hesap gerektirmeden sohbet, hazır çıkartmalar, görevler, anı takvimi, örnek konumlar, profil/tema ekranlarını gösterir. Önizleme modunda iOS ürününde de olduğu gibi gerçek hesaba/partnere yazılmaz ve mikrofon/özel fotoğraf gönderimi kullanılmaz.

İlk kurulum bir süre sürebilir. Sonraki açılışlarda emülatörün uygulama simgesine dokunmak yeterlidir. Kaynaktan tekrar derlemek için `npm run android:demo`; herhangi bir komutu durdurmak için Ctrl+C.

## Yerel iki hesap ile gerçek medya ve eşleşme işlevleri

Aynı SDK, aynı Firestore kuralları, aynı React Native ekranları; hiçbir canlı hesaba bağlantı yoktur.

1. Bir terminalde `npm run android:firebase` çalıştırın (Auth ve Firestore yalnız localhost).
2. İkinci terminalde `npm run android:seed` ile sadece yerel sahte iki hesap oluşturun.
3. Emülatör açıldıktan sonra ikinci terminalde `npm run android:local` ile yerel emülatör paketini üretin. Uygulamada "Zaten hesabım var" seçin, yerel test hesabı `deniz@example.invalid` ya da `duru@example.invalid`, yalnızca bu sahte hesapların parolası `ClassroomDemo2026!`.
4. İkinci Android emülatöründe diğer hesabı açarak çift yönlü sohbet, ses, kamera/fotoğraf, çıkartma, görev, anı ve izinli konum paylaşımı test edilebilir. Kamera/mikrofon/galeri davranışı Android izinlerine ve emülatör donanımına bağlıdır.

## Kapsam ve doğrulama

- Android yerel fotoğraf işleyici (Kotlin/Canvas): kırpma, yakınlaştırma, yazı, çizim, çıkartma; aynı boyut ve JPEG veri sınırları, aynı güvenli JS JPEG denetimi.
- AAC ses, galeri, kamera, klavye ve yerel konum için Android izinleri; iOS Swift modülü değişmedi. Paket içi sesler ve görseller aynıdır.
- Android uzaktan anlık bildirim, FCM yapılandırması ve ayrı Android kanal kayıtları gerektirir. Aday kaynakta kanal/relay ve kural uyumluluğu vardır; **canlı** FCM, Expo push ve yeni rule/relay dağıtımı henüz doğrulanmadı. Varsayılan sunum paketinde kapalıdır. Apple APNs sertifikası Android'de kullanılamaz. Canlı Android dağıtımından önce özel yapılandırma, gerçek iki cihaz testi ve gizlilik/mağaza incelemesi gereklidir.
- Tek seferlik fotoğraf iOS Build 12'de de kapalıdır; Android'de açılmamıştır.
- `npm run typecheck`, `npm run lint`, `npm test`, `npm run test:release`, `npm run android:export`, `npm run android:apk` doğrulama komutlarıdır. APK, gerçek Android Release derleme ve UI smoke kapsamı GitHub Actions **Android Build 12 parity** altında yayınlanır; gerçek mikrofon, kamera, konum ve FCM saha testi bu akışın yerine geçmez.
- APK oluşturma Play Store imzalama/yükleme değildir. Üretim kimlik bilgileri, Firebase Admin anahtarı, kullanıcının mesajı, konumu ve özel fotoğrafı repoya eklenmez.

### Android yerel Firebase UI doğrulaması

Ayrı **Android local Firebase interaction** GitHub Actions akışı gerçek Android APK'sıyla yerel Firebase bağlantısı, iki örnek hesap, metin/medya UI ve fotoğraf düzenleme yollarını sınar. Sunum APK'sı ile yerel Firebase APK'sı farklı test yapılandırmalarıdır; ikisi de aynı Android dalından üretilir. Sonuçlar yalnız ilgili çalışmanın tamamlanıp geçmesiyle doğrulanmış sayılır. Yerel servis düzeyinde, iki sahte hesabın eşleşme/mesaj okuma-yazma ve yetkisiz yazma reddi testi için:

```powershell
npx firebase emulators:exec --config firebase.spark.json --project demo-yanyana --only auth,firestore "node scripts/android-seed.mjs && node scripts/android-local-smoke.mjs"
```

## Gelecekte Google Play (henüz yayımlanmadı)

Sunum için üretilen release APK, test amaçlı yerel Gradle anahtarıyla oluşturulur; Play Store'a konulacak imzalı AAB değildir. Play dağıtımı hazırlanırken ayrı Android yükleme anahtarı ve Play App Signing kurulmalı; anahtar/parola ve FCM yapılandırmaları repoya yazılmamalıdır. Canlı Firebase uygulama yapılandırması, FCM/Expo Android kayıtları ve Firestore/relay adayının doğrulanması ayrı bir adım olarak onaylanır. Android uygulama kimliği `com.sanlibrk.bizbize`, sürüm `0.1.3`, Android `versionCode` başlangıçta `12` olarak korunur. Mevcut Apple kimliği/sertifikası ve paketleri değiştirilmez. Üretim CNG yapılandırması güvenli yerel ortamda `BIZBIZE_ANDROID_BUILD=1` ile `npx expo prebuild --platform android --clean --no-install` komutuyla oluşturulur; doğrulanmış üretim özellikleri ve ayrı Android upload anahtarına bağlı release signing ayarlandıktan sonra Windows'ta `cd android; .\gradlew.bat :app:bundleRelease` komutu AAB üretir. Yerel Firebase/önizleme env ve test anahtarıyla üretilen AAB Google Play'e gönderilmez. İmzalı AAB incelemesi, güncel Play Data Safety ve izin bildirimleri, konum/gizlilik politikası, Android gerçek cihaz testleri ve Play Console kullanıcı onayı tamamlanmadan mağaza gönderimi yapılmayacaktır.
