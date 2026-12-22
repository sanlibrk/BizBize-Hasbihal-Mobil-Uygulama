# BizBize Hasbihal · macOS 0.1.3 (14)

**22 Aralık 2026 durum kesiti:** Mac App Review başvurusu tamamlandı (Waiting for Review). Apple onayıyla otomatik yayın seçili. İnceleme sonucu ve mağazada indirilebilirlik henüz doğrulanmadı.

| Aşama | Kanıt |
|---|---|
| Ürün temeli | [iPhone/iPad 0.1.3 (12)](BIZBIZE_0_1_3_BUILD_12.md); aynı ürün kaynak çizgisi, ayrı Mac Catalyst dağıtımı. |
| Mac hedefi | Apple Silicon ARM64; Intel desteği bu dağıtımın doğrulanmış kapsamı değildir. [Mac uyarlama kaynağı](https://github.com/sanlibrk/BizBize-Hasbihal-Mobil-Uygulama/tree/5fb0542688518c36685c5d5999a16f76ad11fd5c). |
| Native arayüz | [7/7 Mac kontrolü](https://github.com/sanlibrk/BizBize-Hasbihal-Mobil-Uygulama/actions/runs/50974300455); sentetik verilerle sohbet ve ses, çıkartmalar, fotoğraf, harita, Anılar, ortak görev ve profiller. |
| Dağıtım paketi | 0.1.3 (14); imzalanmış uygulama, kategori ve kurulacak dosyaların okuma/çalıştırma izinleri doğrulandı. Apple paket işleme tamamlandı. |
| Mağaza | 7 ayrı Mac ekran görüntüsü; 8 dilde açıklama; inceleme sonrası otomatik yayın. |

## Ürün ve gizlilik

Mac, iPhone/iPad ile aynı iki kişilik ürün tasarımını ve Firebase Spark veri modelini temel alır. Normal fotoğraf, sesli mesaj, çıkartma, görev, Anılar, profil ve isteğe bağlı konum ürün akışlarıdır; tek görünümlük fotoğraf bu dağıtımda etkin değildir. Ağ, kamera, mikrofon, konum ve kullanıcı tarafından seçilen dosya erişimi kullanım amacıyla sınırlandırılmıştır. Konum ve media izinleri kullanıcı davranışına bağlıdır; uygulama açık olmayan erişimi varsaymaz.

Native sentetik ekran testleri, gerçek cihazda kamera ve mikrofon erişimi, iki canlı hesap, APNs teslimi veya tüm macOS sistem ayarları için genelleştirilemez. Uygulamanın Apple tarafından işlenmesi ve incelemeye alınması, onay ve yayın anlamına gelmez. İmzalama malzemeleri, hesaplar ve gerçek kullanıcı içeriği bu açık rapora dahil edilmez.

[Mağaza kaydı](https://apps.apple.com/tr/app/bizbize-hasbihal/id6843872472) · [Yayın günlüğü](../SPARK_IOS_STATUS.md) · [Akademik rapor](../academic/BizBize_Akademik_Rapor.pdf)
