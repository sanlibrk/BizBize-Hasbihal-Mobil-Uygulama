# BizBize Hasbihal: Konuşma metni

Burak Şanlı · 30 slayt · 22 Aralık 2026 durum kesiti. 0.1.3 (12) mobil mağaza, iPhone kabulü, Apple Silicon Mac ve geliştirme adayları ayrı ele alınır.

[Sınıf sunumu (PDF)](BizBize_Sinif_Sunumu.pdf) · [Etkileşimli sunum (HTML)](BizBize_Sinif_Sunumu.html) · [Konuşma metni (PDF)](BizBize_Konusma_Metni.pdf) · [Teknik rapor](BizBize_Akademik_Rapor.pdf)

## Slayt 01. BizBize Hasbihal

Bu sunum BizBize’nin kullanıcı akışını, yazılımı nasıl kurduğumuzu ve hangi sonuçları gerçekten doğruladığımızı anlatıyor. Ana örnek iPhone ve iPad için yayımlanan 0.1.3 Build 12. Aynı ürün kaynağını iki iPhone’da denediğimiz paket, mağazadaki paketten farklı imzalandı. Mac sürümünü ve geliştirme dallarını ayrı değerlendiriyoruz.

## Slayt 02. Bir çift, tek özel alan

Uygulama açık bir sosyal ağ olarak değil, davetle bağlanan iki kişilik alan olarak tasarlandı. Konumu paylaşmak zorunlu değil. Görevler sohbetin içinde erişilebilirken tarihli notlar ayrı bir sekmede duruyor; böylece gündelik konuşma ile saklanması istenen anılar ayrılıyor.

## Slayt 03. Davet kodundan sohbete

Davet ekranı, kimlik doğrulamasını atlamanın yolu değil. Bekleyen kodla tamamlanmış eşleşme ayrı durumlardır. İki hesaplı emülatör ve örnek dünya birbirine eşdeğer kanıt sayılmaz; örnek dünya gerçek bir partnerle ileti kurmaz.

## Slayt 04. Aynı ürün, üç kaynak çizgisi

Karşılaştırma aynı kullanım alanının değişik işletim modellerini gösteriyor. App Store paketi Fastify ana daldan üretilmedi; Flutter da iOS uygulamasının yeniden derlenmiş biçimi değil. Hesaplar ve ortak içerikler bu hatlar arasında kendiliğinden taşınmaz.

## Slayt 05. Kimlik başka, veri yetkisi başka

Kullanıcının kim olduğunu bilmek, her belgenin ona ait olduğunu söylemez. Firestore kuralları isteğin geldiği hesabı ilgili üyelik ve işlemle birlikte kontrol eder. İstemcide düğme gizlemek güvenlik kuralının yerine geçmez.

## Slayt 06. Eşleşme doğrulanmadan sohbet açılmaz

Bir yükleme göstergesini kısaltmak için eşleşme kontrolünü kaldırmak eski bir hatayı geri getirebilir. Durum makinesi, doğrulanmış çift ve üyeler hazır olduğunda sohbeti açıyor. Rex ve Teddy’li bekleme görünümü, kimlik ve erişim kararından ayrı bir arayüz katmanı.

[Koddaki satırlar](https://github.com/sanlibrk/BizBize-Hasbihal-Mobil-Uygulama/blob/6f5304594be00c39feab3e60f02fd9b6af3d2b89/src/lib/pairStartup.ts#L21-L31)

## Slayt 07. Bildirim, mesaj yazımının koşulu değil

Sistem, mesajın karşı tarafa ulaşmasını bildirim sisteminden ayrı ele alıyor. Kod yalnız kesin kural reddinde, önceki atomik işlem yazmamışken ve eşleşme bağlamı değişmemişken yalnız mesajı tekrar dener. Belirsiz ağ hatasını tekrar etmek kopya mesaj oluşturabileceğinden aynı biçimde ele alınmaz.

[Koddaki satırlar](https://github.com/sanlibrk/BizBize-Hasbihal-Mobil-Uygulama/blob/6f5304594be00c39feab3e60f02fd9b6af3d2b89/src/lib/chatCommit.ts#L6-L16)

## Slayt 08. Sohbet yazımı ve klavye

Klavyenin açılmadan kapanması ve gereğinden ağır hareket etmesi gerçek cihazda bildirilmiş sorunlardı. Akışın hedefi ek tutamaç koymadan mesaj kutusunu sistem klavyesiyle birlikte taşımak. Bir simülatörün derlemeyi açması, iPhone’da klavyenin akıcı çalıştığını kanıtlamaz.

## Slayt 09. Alıntıya basınca asıl mesaja dön

Sağa kaydırma ya da menüde Yanıtla ile başka bir mesaj iliştirilebilir. Alıntıya dokunulduğunda hedef yüklü değilse Build 12 kaynağı bir kesin hedef ve sınırlı bir bağlam penceresi ister. Eski veya erişilemeyen bir hedef, farklı çifte ait içerikle doldurulmaz.

[Koddaki satırlar](https://github.com/sanlibrk/BizBize-Hasbihal-Mobil-Uygulama/blob/6f5304594be00c39feab3e60f02fd9b6af3d2b89/src/lib/sparkReplyWindow.ts#L6-L16)

## Slayt 10. Mesaj menüsü: yerel ve ortak işlem

Bu tasarımın amacı yerel gizleme ile iki kişinin ortak kaydını değiştirmeyi açıkça ayırmak. 15 dakika sınırı aday kurallarda gönderim saati ve sunucu istek saatiyle değerlendirilir. Daha önce alınan ekran görüntüleri, kopyalar veya teslim edilmiş bildirimler geri alınmış sayılmaz. Yayımlanan derleme 12’nin kaynak yapılandırmasında mesaj düzenleme ve silme etkin; tek görünümlük fotoğraf ise kapalı.

## Slayt 11. Fotoğraf: seç, düzenle, gönder

Fotoğraf düzenleme ile fotoğrafın gönderilmesi iki ayrı işlem. Normal sohbet fotoğrafına yazılan açıklama, görsele çizilen metin değildir. Profil, kişisel çıkartma ve anı akışları benzer seçim ve düzenleme araçları kullanır; çıktının ölçüsü ve son düğmenin işlevi bağlama göre ayrılır.

## Slayt 12. Sesli mesaj ve sesli anı

Ses kaydı, özel âna gönderilen bir medya türü. Sohbet ile Anılar aynı kayıt deneyimine yaklaşır ama aynı veri kaydına yazılmaz. Dosyayı seçme, yükleme, partnerden oynatma ve fiziksel cihazdaki ses yönlendirmesi ayrı ayrı sınanması gereken adımlar.

## Slayt 13. 333 yerleşik Rex ve Teddy çıkartması

Sayı, yerleşik Rex ve Teddy kataloğuna ait. Kategori ve arama tasarımı yüzlerce çıkartmayı tek listede arama yükünü azaltıyor. İzin reddi yaşanan eski cihaz paketi ile yeni kaynakta koşulan kural testini birbirine karıştırmadan, aynı alıcıya gerçek cihazdan teslim ayrıca bakılmalı.

## Slayt 14. Profil adı ve takma ad aynı şey değil

Bir kişinin seçtiği profil ismi ortak alanda görülebilir. Diğer kişinin yazdığı özel takma ad, yalnız kendi cihazında görüntüyü değiştirir; partnerin profil fotoğrafını veya hesabını değiştirmez. Bu ayrım uygulamanın ilgili ekranlarında tutarlı kalmalı.

## Slayt 15. Yazıyor, çevrimiçi ve tikler

Bildirim gelmesi, mesajın karşı cihaz tarafından okunduğu anlamına gelmez. Okundu paylaşımı uygun metin balonunun görünürlüğüne bağlı; çevrimiçi ve son görülme ayrı tercihlerdir. Uygulama arka planda veya bağlantısızken geçici durum sinyalleri kalıcı doğruluk iddiası değildir.

## Slayt 16. Haritada iki ayrı hedef

Harita sürekli canlı takip garantisi vermez. Kullanıcı paylaşımı durdurduğunda erişim ve kaydın kaldırılması ayrı kurallara bağlıdır. Ekrandaki hedef düğmeleri yalnız doğru kullanıcı ve doğru eşleşme için geçerli bir ölçüm varsa çalışmalıdır.

[Koddaki satırlar](https://github.com/sanlibrk/BizBize-Hasbihal-Mobil-Uygulama/blob/6f5304594be00c39feab3e60f02fd9b6af3d2b89/src/lib/locationFocus.ts#L15-L25)

## Slayt 17. Görevler: tek atama, çift onayı

Görevlerin ana listede sohbeti kalabalıklaştırması yerine ayrı panelde açılması hedeflendi. Ortak görevde tek kişinin iki onay vermesi, çift onayı değildir. Anıya dönüşüm bir başka kullanıcı eylemi; tamamlandı diye otomatik olarak kişisel arşive alınmıyor.

## Slayt 18. Anılar ve kişiselleştirme

Anılar sohbetteki tüm medyanın otomatik kopyası değildir. Kullanıcının seçtiği kartta tarih, not ve isteğe bağlı ekler var. Uygulama dili ile mağazanın hangi dillerde listelendiği de farklı ayarlar; eski simülatör görüntüleri bugünkü adayın ekran kaydı değildir.

## Slayt 19. Tarihsel uygulama ekranları

Bu üç ekran önceki mühendislik kesitinden. Arayüzü göstermek için sentetik sohbet kullanıldı; kişisel mesaj yok. Görselleri tarihsel olarak etiketliyorum çünkü yeni sürümün kabulü için güncel iPhone/iPad ekranı ve aynı kapsam ayrı ayrı doğrulanmalı.

## Slayt 20. Sohbet ve bildirim iki ayrı zincir

Bir bildirim servisinin isteği kabul etmesi, kilit ekranında göründüğünü kanıtlamaz. Canlı sistemde genel bildirim iPhone’da görülmüş olsa da bu kısa mesaj önizlemesi ya da özel sesin doğrulaması değil. Bu akışta ham mesaj veya kişisel cihaz bilgisi kanıt olarak paylaşılmaz.

## Slayt 21. Önizleme açıkken bile metin koşullu

Önizleme düğmesinin yeşil olması tek başına yeterli değil. Cihaz kaydındaki rıza, olayın zamanı ve yetkili çift kapsamı sınanır; iOS kilit ekranı ayarı ayrıca uygulanır. Fotoğraf açıklaması, ses, çıkartma veya tek görünümlük içerik düz metin önizlemesi değildir.

## Slayt 22. 13 özgün ses ve medya türleri

Ses tercihi bu kurulum içindir; seçimin mağazadaki her cihazda çaldığı sonucu çıkarılmaz. Medya için aday, içerik yerine yalnız türü gösteren sabit üç cümle kullanır. Yerel doğrulama ile canlı bildirim teslimi aynı kanıt değildir.

## Slayt 23. Tek görünümlük fotoğraf henüz kapalı

Bu özellik Build 12’de etkin değil; yeni ürün ekranlarında çalışıyor gibi gösterilmiyor. Kodun yerel denemesi, gerçek dağıtımda süresi dolan içeriğin silindiğini ve iki cihazdan aynı anda yalnız bir açmanın çalıştığını göstermez. Ekran koruma önlemleri de güvenli kopyalanamazlık garantisi değildir.

## Slayt 24. Kanıtın dört farklı seviyesi

Yerel testler üçüncü hesabın reddi veya uygulamanın veri sözleşmesi gibi kontrollerde değerlidir. Native arşiv, Objective-C/Swift ve JS varlıklarının derlenmesine dair farklı kanıt verir. Uygulama arka plandayken bildirim ve ses için fiziksel iPhone testi gerekmeye devam eder.

## Slayt 25. Gerçek cihazda kabul sırası

Kabul testinin amacı bir özelliğin arayüzde görünmesi değil, iki tarafta doğru davranması. Cihaz, yapı ve test edilen özellik kaydedilir. Örneğin iPhone’da metin önizlemesi açık ve kapalı ayrı mesajla, Odak ve iOS önizleme ayarı dikkate alınarak sınanır.

## Slayt 26. 0.1.3 yayında: iPhone ve iPad

Türkiye mağazasında iPhone ve iPad için 0.1.3 doğrulandı. İki iPhone’da denenen paketle mağaza sürümü aynı ürün kaynağından geliyor, ama dağıtım imzaları ayrı. Apple Silicon Mac Catalyst için yedi sentetik arayüz kontrolü geçti; 0.1.3 (14) Apple incelemesine gönderildi. Otomatik yayın seçili, henüz Mac mağazasında yayında değil.

## Slayt 27. İmzalı paket neyi içeriyor?

Bu ayrım yayımlanacak özellik listesinin temelidir. Derleme 12’nin kaynak yapılandırmasında mesaj düzenleme ve silme etkin. Bir ayarın etkin olması, ilgili canlı akışın her cihazda doğrulandığı anlamına gelmez. Tek görünümlük fotoğraf mobil mağaza sürümünde yer almıyor. Bildirimlerde uygulama ayarı ve sistem tercihlerinin birlikte ne yaptığı ayrı test konusu.

## Slayt 28. Mağaza malzemeleri ve veri sınırı

Önceki sunum ekranları App Store görsel setiyle aynı değil. Mobil mağazada 21, Mac için 7 Türkçe örnek ekran doğrulandı; her iki platformun açıklamaları sekiz dilde. Ürün açıklaması özel iki kişilik uygulamayı tanımlar, doğrulanmamış özellikleri satış vaadi yapmaz. Destek, gizlilik ve inceleme notları uygulamayla aynı kapsamı ifade etmeli.

## Slayt 29. Ürünü özellik değil, davranış anlatır

Bu çalışma yalnız ekranlardan ibaret değil; kullanıcı isteğini veri yetkisine, geliştirme kararını doğrulamaya bağlama çalışması. Hangi sürümde neyi gösterdiğimizi ve hangi testin nerede geçtiğini ayırınca ilerlemeyi daha dürüst ölçüyoruz. Açık sonuçlar sonraki sürüm için izleme maddesi olarak kalıyor.

## Slayt 30. Kaynağı açıp kontrol edin

Paylaşılan kaynaklar açık kod, sentetik ekran veya sürüm bağlantılarıdır. İmzalama kimliği, hesap bilgisi ve kişisel sohbet dokümana taşınmaz. Son slayt, hangi iddiayı hangi kanıtla denetleyebileceğinizi gösterir.

## Açık kanıt bağlantıları

[Yayımlanan Build 12 kaynak ağacı](https://github.com/sanlibrk/BizBize-Hasbihal-Mobil-Uygulama/tree/c1555729d67f2c82b35deb6876ac4ba17f8f355f) · [Önceki adayın arşiv koşusu](https://github.com/sanlibrk/BizBize-Hasbihal-Mobil-Uygulama/actions/runs/50465549352) · [Türkiye App Store kaydı](https://apps.apple.com/tr/app/bizbize-hasbihal/id6843872472?l=tr) · [Akademik rapor](BizBize_Akademik_Rapor.pdf)
