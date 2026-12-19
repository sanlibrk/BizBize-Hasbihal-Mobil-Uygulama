# Sürümler ve kaynak erişimi

**Güncel iOS adayının kaynağı** [`6f53045`](https://github.com/sanlibrk/BizBize-Hasbihal-Mobil-Uygulama/tree/6f5304594be00c39feab3e60f02fd9b6af3d2b89); son doğrulanan mağaza sürümü 0.1.2 ve imzalı iPhone test adayı 0.1.3 (12). [Ayrıntılı durum](releases/BIZBIZE_0_1_3_BUILD_12.md). Aşağıdaki dallar kendi amaçlarıyla korunur.

Biz Bize tek ürünün iki backend uygulamasını içerir. Ana dal, tarihsel inceleme ve iOS yayın kaynakları şu şekilde ayrılır:

| Sürüm | Kaynak | Kullanım amacı |
|---|---|---|
| **Kendi backend’i · ana dal** | [`main`](https://github.com/sanlibrk/BizBize-Hasbihal-Mobil-Uygulama/tree/main) | PostgreSQL uygulamasının geliştirme ve kurulumu |
| **Firebase · tarihsel** | [`archive/firebase`](https://github.com/sanlibrk/BizBize-Hasbihal-Mobil-Uygulama/tree/archive/firebase) | Önceki uygulamanın kod incelemesi ve mimari karşılaştırma |
| **Spark iOS · cihaz adayı** | [`6f53045`](https://github.com/sanlibrk/BizBize-Hasbihal-Mobil-Uygulama/tree/6f5304594be00c39feab3e60f02fd9b6af3d2b89) | Ayrı iPhone/iPad derleme ve kabul hattı |
| Firebase’in değişmez temel görüntüsü | [`0692aaa`](https://github.com/sanlibrk/BizBize-Hasbihal-Mobil-Uygulama/tree/0692aaa4a6a62ad3efbd6d29e54a9e24a2dc73a7) | Rapordaki tarihsel iddiaları aynı kod üzerinde yeniden kontrol etme |

Arşiv dalındaki açıklayıcı README notları değişebilse de bu raporun Firebase kaynak referansı yukarıdaki değişmez commit’tir. Arşivlenmiş olması kaynak kodu silmez ve uygulamayı bulutta otomatik dağıtmaz. Firebase projesi, kullanıcıları ve dosyaları bu düzenleme kapsamında değiştirilmez.

## Aktif sürümü ayrı klasörde açmak

```bash
git clone --branch main https://github.com/sanlibrk/BizBize-Hasbihal-Mobil-Uygulama.git BizBize-Backend
cd BizBize-Backend
npm ci
npm run backend:up
npm run web
```

Node.js 22.18+ ve çalışan Docker Desktop gerekir. Doğrulama kodları yerel [Mailpit kutusunda](http://localhost:8025) görünür. [Güncel kurulum](BACKEND_SETUP.md).

## Firebase sürümünü ayrı klasörde incelemek

```bash
git clone --branch archive/firebase --single-branch https://github.com/sanlibrk/BizBize-Hasbihal-Mobil-Uygulama.git BizBize-Firebase
cd BizBize-Firebase
```

[Firebase teknik raporunu](FIREBASE_EDITION.md) okuyun; ardından arşiv klasöründeki `docs/FIREBASE_SETUP.md` ve `TESTING.md` adımlarını izleyin. Firebase’in `.env` değişkenleri, emülatörleri ve bulut servisleri güncel backend’in ayarlarıyla aynı değildir. İki sürümün `.env` dosyalarını ve veritabanı verilerini birbirine kopyalamayın.

## Spark iOS adayını ayrı incelemek

```bash
git clone --branch qa/ios-core-1219 --single-branch https://github.com/sanlibrk/BizBize-Hasbihal-Mobil-Uygulama.git BizBize-iOS-Aday
cd BizBize-iOS-Aday
git checkout --detach 6f5304594be00c39feab3e60f02fd9b6af3d2b89
```

Bu kaynak **0.1.3 (12) çekirdek iOS test adayıdır**; imzalı cihaz paketi veya Apple mağaza indirmesi değildir. Sunucu yapılandırması ve build profili ayrıdır; yerel deneme için dalın kendi Firebase kurulum rehberini, yayın kapsamı için [kanıt tablosunu](releases/BIZBIZE_0_1_3_BUILD_12.md) kullanın. [Daha geniş QA kesiti](https://github.com/sanlibrk/BizBize-Hasbihal-Mobil-Uygulama/tree/d0cbce1e59019ad44b5a13dbf69a78f5734d5d27) çekirdek paketin yerine geçmez. [Tarihsel 0.1.0 (5) kaydı](SPARK_IOS_STATUS.md#10-aralık-2026-4-numaralı-paketten-5e) iOS yayın günlüğünde korunur.

## Android istemcisini ayrı çalıştırmak

Aktif `main` dalındaki [`android-flutter/`](../android-flutter/) ayrı Flutter projesidir. [Kurulum rehberi](../android-flutter/README.md) yerel önizlemeyi ve Fastify/PostgreSQL sunucusuyla çalıştırmayı açıklar. Bu istemci yeni bir backend sürümü değildir ve Firebase arşivine bağlanmaz.

## Sürüm politikası

- Varsayılan depo dalı **`main`**; Spark iOS paketi ayrı, sabit kaynak commit’ten hazırlanır.
- Yeni özelliğin hangi backend ve istemci kesitine ait olduğu kaynak ve testlerle açıkça belirtilir.
- Firebase arşivinin işlevsel kodu tarihsel inceleme amacıyla korunur; aynı anda ikinci aktif yayın hattı taahhüt edilmez.
- Mimari raporlar davranış farklarını açıklar; iki sürümün performans, güvenlik veya maliyet açısından eşdeğer olduğu varsayılmaz.
- Firebase hesabı ile güncel backend hesabı farklı kimlik sistemleridir. Otomatik hesap, parola veya içerik taşıma uygulanmamıştır.
- İki sürüm aynı kullanıcının canlı verilerine birlikte yazan hibrit bir sistem değildir.

[Karşılaştırmalı vaka çalışması](CASE_STUDY.md) · [Firebase raporu](FIREBASE_EDITION.md) · [Kendi backend raporu](BACKEND_EDITION.md) · [Ana sayfa](../README.md)
