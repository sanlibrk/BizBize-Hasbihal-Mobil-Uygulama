# BizBize Hasbihal · Ayrı macOS sürümü

Ayrı Mac Catalyst hedefi, Apple Silicon için macOS uygulaması üretir. Aynı App Store kaydı ve paket kimliği hedeflenir. Bu, iPad paketinin Mac'te çalışmasıyla aynı şey değildir. Standart iPhone/iPad üretimi değişmez: Catalyst yalnızca ayrı çalışma dizininde `BIZBIZE_BUILD_MAC_CATALYST=1` ile açılır.

## Doğrulama sırası

1. Temiz Xcode derlemesinde arm64 ve **Mac Catalyst** ikilisini doğrula. Derleme işi imzasızdır; sahte hesap/gerçek veri kullanmaz, canlı bildirimleri açmaz ve mağazaya yüklemez.
2. Apple Silicon Mac'te gerçek çalıştırma: açılış ve eşleşme, eski Mac kullanıcı oturumu ve taslaklarının taşınması veya açık yeniden giriş akışı, sohbet geçmişi, fiziksel klavye, fare, kes/yapıştır ve pencere boyutları. Yazı alanına tıklayınca ekran klavyesi çıkmamalı; çıkartma açılabilmeli ve kapandığında odak yazı alanına dönmeli.
3. Ayrı gönderici/alıcı test hesaplarıyla: sohbet, standart/kişisel çıkartmalar, ses, fotoğraf ve izinler, görevler, anılar, konum ve bildirimler. Bildirimleri Mac'e ait imzalı adayda ve açık/kapalı önizleme ile ayrıca doğrula; Expo/Apple teslimi ve medya etiketleri imzasız derlemeyle kanıtlanmış sayılmaz. Mikrofon, kamera ve konum için izin reddi de test edilir. Mağaza adayı önceki sürümden özellik eksiltmez.
4. Aynı gerçek adayda yedi Mac mağaza ekranı: sohbet, çıkartmalar, fotoğraf/ses, görevler, konum, anılar ve görünüm/profil. 2560×1600 piksel, şeffaflık yok; yalnızca örnek hesap/konum kullan. iPhone/iPad setlerine Mac görüntüsü koyma.
5. App Store imzası ve yetkilerini Mac için ayrıca doğrula; iOS profili bunu kanıtlamaz. Ardından mevcut mağaza kaydına macOS sürümü ekle, yedi Mac görselini o sürüme yükle. Uyumluluk üzerinden sunulan iPad uygulamasının Mac'te nasıl güncellendiği denenmeden incelemeye gönderme.

[Apple: platform ekleme](https://developer.apple.com/help/app-store-connect/create-an-app-record/add-platforms/) · [Apple: Mac'te iPhone/iPad erişilebilirliği](https://developer.apple.com/help/app-store-connect/manage-your-apps-availability/manage-availability-of-iphone-and-ipad-apps-on-macs-with-apple-silicon/) · [Apple: mağaza görsel boyutları](https://developer.apple.com/help/app-store-connect/reference/app-information/screenshot-specifications)
