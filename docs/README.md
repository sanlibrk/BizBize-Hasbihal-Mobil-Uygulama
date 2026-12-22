# Biz Bize · Dokümantasyon dizini

Bu dizin, aynı mobil ürünün Firebase ve kendi backend uygulamalarını karşılaştırmalı olarak sunar. **iOS test paketi Firebase Spark kullanır.** Ana daldaki Fastify/PostgreSQL uygulaması ve önceki Firebase arşivi ayrı karşılaştırma kaynaklarıdır.

## Mobil Uygulama Geliştirme dersi

**Yayın:** iPhone ve iPad için [0.1.3 (12) Türkiye App Store’da yayında](https://apps.apple.com/tr/app/bizbize-hasbihal/id6843872472). Apple Silicon Mac 0.1.3 (14) Apple incelemesinde; [Mac yayın dosyası](releases/BIZBIZE_0_1_3_MAC_BUILD_14.md). Tarihsel doğrulama ve sürüm kapsamı, [sürüm kapsamı ve kanıt tablosunda](releases/BIZBIZE_0_1_3_BUILD_12.md) ayrıntılı anlatılır.

- [Akademik teknik rapor](academic/BIZBIZE_AKADEMIK_RAPOR.md) · [PDF](academic/BizBize_Akademik_Rapor.pdf) · [Word](academic/BizBize_Akademik_Rapor.docx)
- [Güncel sınıf sunumu (30 slayt, PDF)](academic/BizBize_Sinif_Sunumu.pdf) · [Web sunumu](academic/BizBize_Sinif_Sunumu.html) · [Konuşma metni PDF](academic/BizBize_Konusma_Metni.pdf) · [Konuşmacı notları](academic/BIZBIZE_KONUSMACI_NOTLARI.md) · [Slayt metin kaynağı](academic/BIZBIZE_SUNUM_KAYNAGI.json)
- [Spark iOS yayın günlüğü](SPARK_IOS_STATUS.md): Tarih sıralı sürüm geçmişi, yöntem ve kanıt sınırları.

## Çalışmayı değerlendirmek için

| Belge | İçerik |
|---|---|
| [Mühendislik vaka çalışması](CASE_STUDY.md) | Problem, inceleme soruları, yöntem, mimari karşılaştırma, kanıt ve sınırlılıklar |
| [Sürümler ve kaynak erişimi](VERSIONS.md) | Aktif dal, Firebase arşivi, değişmez kaynak görüntüsü ve ayrı klasörde inceleme |
| [Firebase uygulaması](FIREBASE_EDITION.md) | Yönetilen kimlik, Firestore dinleyicileri, callable Functions, özel Storage ve SafeSearch |
| [Kendi backend uygulaması](BACKEND_EDITION.md) | API, oturum/kod tasarımı, SQL tutarlılığı, fotoğraf işleme, konum rızası ve işletim |

Önerilen sıra: vaka çalışması → iki teknik rapor → ilgili kaynak/test dosyaları. Bu belgeler kişisel yazılım mühendisliği çalışmasının raporlarıdır; değerlendirmeler kaynak kod ve doğrulama kanıtlarına dayanır.

## PostgreSQL vaka uygulamasını çalıştırmak için

| Belge | İçerik |
|---|---|
| [Ücretsiz sunucusuz pilot](FREE_PILOT_DEPLOY.md) | Vercel Hobby, Neon Free, gerçek e-posta ve TestFlight hazırlığı |
| [Backend kurulumu](BACKEND_SETUP.md) | Docker/Mailpit, yerel kullanım, üretim şablonu ve sorun giderme |
| [Mimari özeti](ARCHITECTURE.md) | Güncel servis sınırları ve veri yaşam döngüsü |
| [API sözleşmesi](API.md) | Hesap ve ortak alan endpoint’leri, hata ve kapasite sınırları |
| [Güvenlik modeli](SECURITY.md) | Yetkilendirme, saklama, veri silme ve operasyonel sorumluluklar |
| [Moderasyon](MODERATION.md) | Bildirim, özel fotoğraf onayı ve operatör süreci |
| [Bağımlılık taraması](DEPENDENCY_AUDIT.md) | Tarihli tarama bulguları ve kalan bildirimler |
| [Test rehberi](../TESTING.md) | Yerel kontroller, PostgreSQL entegrasyonu ve tarayıcı regresyonu |
| [Katkı rehberi](../CONTRIBUTING.md) | Kaynak düzeni, iş kuralı ve değişiklik kontrolü |

## Flutter Android istemcisi

| Belge | İçerik |
|---|---|
| [Kurulum ve istemci kaynakları](../android-flutter/README.md) | Yerel önizleme, aktif API bağlantısı ve Android derleme adımları |
| [Doğrulama rehberi](../android-flutter/docs/QA.md) | Flutter testleri, sentetik iki hesap akışı ve cihaz kontrol listesi |
| [Android yayın hazırlığı](../android-flutter/docs/GOOGLE-PLAY.md) | Play imzalama, veri güvenliği beyanı ve yayın koşulları |

## Yayın hazırlığı için

[0.1.3 mağaza taslağı ve 7+7 ekran görseli planı](app-store-0.1.3/release-gates.md), [yayın kontrol listesi](RELEASE_CHECKLIST.md), [iPhone kabul rehberi](../IPHONE_TEST.md), [App Store metinleri](APP_STORE_METADATA.md), [App Privacy çalışma sayfası](APP_PRIVACY.md) ve [inceleme notları](APP_REVIEW_NOTES.md) kaynak hazırlığını canlı hizmet ve cihaz kabulünden ayırır.

Kullanıcı metinleri: [Gizlilik](PRIVACY.md) · [Kullanım koşulları](TERMS.md) · [Destek](SUPPORT.md).

Firebase’i çalıştırmak için güncel backend rehberini kullanmayın; [Firebase kaynak görüntüsündeki kurulum rehberini](https://github.com/sanlibrk/BizBize-Hasbihal-Mobil-Uygulama/blob/0692aaa4a6a62ad3efbd6d29e54a9e24a2dc73a7/docs/FIREBASE_SETUP.md) izleyin. Eski bağımlılıkların güvenliği veya bulut yapılandırmasının hâlen geçerli olduğu varsayılmamalıdır.

[Ana sayfaya dön](../README.md)
