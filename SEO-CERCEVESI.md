# Bulunabilirlik çerçevesi

Bu belge site sahibi ve siteyi geliştiren herkes için yazıldı. Belge arama motoru uyumunu anlatır. Yapay zekâ aramalarına uyum da bu belgededir.

Çerçeve 25 Aralık 2026 Cuma günü kuruldu. Site o gün arama motorlarına açıldı.

## Çerçeve neyi korur?

Çerçeve üç işi korur:

1. Arama motoru her sayfayı bulur.
2. Arama motoru her sayfayı okur.
3. Arama motoru sayfanın neyi anlattığını anlar.

Yapay zekâ yanıt araçları da siteyi aynı kurallarla okur. Sohbet tabanlı arama hizmetleri bu araçlara örnektir.

## Kurallar kodda nerede durur?

Her kuralın tek bir kaynağı vardır. Sayfalar bu kaynağı kullanır.

Makine dosyalarını ortak bir paket yazar. Paketin adı `bulunabilirlik` olur. Paket [atonota/bulunabilirlik](https://github.com/atonota/bulunabilirlik) deposundadır. Üç site aynı paketi kullanır.

- Paketin ayarları `bulunabilirlik.config.mjs` dosyasındadır.
- Dizine açma ayarı `src/site.config.mjs` dosyasındadır. Ayarın adı `SEARCH_INDEXING` olur.
- Robot bilgisini `src/lib/robots.mjs` dosyası yazar.
- Sayfa başındaki bilgileri `src/layouts/Base.astro` dosyası yazar. Asıl adres ve dil bağlantıları paketten gelir.
- Yapısal veriyi `src/lib/seo.ts` dosyası üretir. Dosya paketin JSON-LD yardımcılarını kullanır. Yapısal veri, sayfanın ne anlattığını makineye söyler.
- Güvenlik dosyasını `src/integrations/machine-files.ts` dosyası yazar.
- Haber akışını `src/pages/[lang]/feed.xml.ts` dosyası yazar.
- Sayfa tarihlerini `src/lib/dates.mjs` dosyası Git geçmişinden okur.

Paket derlemeden sonra şu dosyaları yazar:

- `robots.txt` ve `ai.txt`,
- `llms.txt` ve `llms-full.txt`,
- her sayfanın Markdown kopyası, örneğin `/de.md`,
- `sitemap.xml` ve `sitemap.txt`,
- `.well-known/tdmrep.json`,
- IndexNow anahtar dosyası.

Site bu dosyalardan birini kendisi yazarsa derleme durur.

## Her sayfada ne olur?

Her sayfa şu bilgileri taşır:

- Sayfanın kendi başlığı vardır. Başlık aynı dilde başka sayfada geçmez.
- Sayfanın kendi açıklaması vardır. Açıklama 70 ile 160 karakter arasındadır. Açıklama aynı dilde başka sayfada geçmez.
- Sayfa kendi asıl adresini gösterir. Bu bilginin adı `canonical` olur.
- Sayfa öteki dillerdeki kopyalarını gösterir. Bu bilginin adı `hreflang` olur. Her kopya ötekilere geri bağlantı verir.
- Paylaşım kartı bilgileri vardır. Kartın adresi asıl adresle aynıdır.
- Yapısal veri vardır. Yapısal veri kurumu, siteyi, sayfayı ve sayfa yolunu tanımlar.
- Kurum her sayfada aynı kimlikle geçer. Kurumun kod sayfası da yapısal veride durur.
- Kurum bilgisi şirketin gerçek adını, yasal adını ve kayıtlı adresini taşır.
- Ürün sayfası bir yazılım ürününü tanımlar.
- Platform sayfası teknik bir makaleyi tanımlar.
- Ana sayfa üç açık kod deposunu lisanslarıyla tanımlar. Aynı depolar ana sayfadaki "Herkese açık kaynak kodu" bölümünde görünür.
- Fiyat yalnız sayfada görünüyorsa yapısal veriye girer. Bugün üç sayfada fiyat vardır: ana sayfa, ürünler sayfası ve platform ürünü. Teklif bilgisi "stokta var" gibi bir söz taşımaz. Ortamlar henüz kurulmadı.
- Bilgi bankası rehberindeki numaralı adımlar yapısal veride de durur. Bilgi bankası, destek sayfasının bağlandığı rehberlerdir.
- Her dilde ürünü anlatan tek bir cümle vardır. Cümle ana sayfada görünür. Aynı cümle yapısal veride de durur. Cümle `src/i18n` dosyalarındaki `entity.description` anahtarındadır.
- Sık sorulan soru sayfada görünüyorsa yapısal veri soruları da taşır. Görünmeyen soru yapısal veriye girmez.
- Sayfada tek bir ana başlık vardır. Alt başlıklar sırayı atlamaz.
- Değişiklik tarihi sayfada görünür. Aynı tarih yapısal veride ve site haritasında da durur.
- Değişiklik tarihi, kayıt dosyasının son Git değişikliğidir. Derleme günü tarih olarak kullanılmaz. Yayın akışında Git geçmişi olmayan kayıt derlemeyi durdurur.
- Ana içerikte bir ana başlık ve en az 60 kelime vardır. Bu metin JavaScript olmadan da görünür.
- Sayfa başında yalnız sayfa başına ait öğeler durur. Başka bir öğe arama motorunun okumasını bozar.

## Dizine açma kuralı

Dizine açık sayfa şu robot bilgisini taşır:

`index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1`

Bu bilgi arama motoruna dört şey söyler:

- Arama motoru sayfayı listeler.
- Arama motoru bağlantıları izler.
- Özet metin istenen uzunlukta olabilir.
- Büyük görsel önizleme açıktır.

Dört tür sayfa dizine girmez:

1. Teşekkür sayfası.
2. Eski adresten yeni adrese yönlendiren sayfa.
3. Bulunamayan sayfa.
4. Kök adres. Kök adres ziyaretçiyi Almanca ana sayfaya gönderir.

Bu sayfalar `noindex, follow` bilgisini taşır.

Siteyi yeniden kapatmak isterseniz şu adımları izleyin:

1. `src/site.config.mjs` dosyasını açın.
2. `SEARCH_INDEXING` satırının sonundaki `true` değerini `false` yapın.
3. Değişikliği ana dala gönderin.

Bundan sonra her sayfa `noindex, nofollow` bilgisini taşır.

Çerez bandı sayfanın sonundadır. Bant ana içerikten sonra gelir. Böylece arama motoru önce ürün metnini okur. Bant görünürken sayfanın başında ikinci bir atlama bağlantısı çıkar. Klavye kullanan kişi bu bağlantıyla banda geçer.

Çerez bandı, tablo penceresi ve alt bilgi notları `data-nosnippet` işaretini taşır. Bu işaret metnin arama özetine girmesini engeller. Yapay zekâ yanıtları da bu metni kullanmaz.

## Botlar

Arama motorları siteyi okur. Yapay zekâ arama botları da siteyi okur. Model eğitimi yapan botlar da siteyi okur ve kullanır. Bu, sahibin 26 Aralık 2026 Cumartesi günkü kararıdır. Bu karar 1 Aralık 2026 Salı günkü eski kararın yerine geçer.

İzin yalnız şirketin kendi içeriğini kapsar. Bu içerik site metinleri, kendi görsellerimiz, logolarımız ve koddur. Başkalarına ait fotoğraflar kendi lisanslarıyla kalır. Örneğin Unsplash fotoğrafları böyledir. Bu sınır botların erişimini kısıtlamaz.

Hiçbir bota engel konmaz. Şu dört kural bu yüzden geçerlidir:

1. `robots.txt` dosyasına `Disallow` satırı yazmayın.
2. `ai.txt` dosyası eğitime izin vermeye devam etsin.
3. Sayfalara `tdm-reservation`, `noai` ya da `noimageai` etiketi eklemeyin.
4. `.well-known/tdmrep.json` dosyasında `tdm-reservation` değeri `0` kalsın.

Testler bu kuralları denetler. Testler `tests/indexing.spec.ts` ve `tests/seo-meta.spec.ts` dosyalarındadır.

Bir bot eklemek için şu adımları izleyin:

1. Bot listesi `bulunabilirlik` paketindedir. Paketin `src/crawlers.mjs` dosyasını açın.
2. Botun adını uygun listeye yazın. Bütün listelerdeki botlar siteyi okuyabilir.
3. Paketin testlerini çalıştırın. Sonra yeni bir sürüm etiketi verin.
4. Sitenin `package.json` dosyasında etiketi güncelleyin.

Barındırma tarafında bir güvenlik duvarı olabilir. Duvarın botları engellemediğini denetleyin. Duvar botları engellerse site yapay zekâ aramalarında görünmez.

## Site içi bağlantılar

Her dizine açık sayfaya en az bir başka sayfadan gerçek bir bağlantı gider. Bağlantısız sayfaya "yetim sayfa" denir. Sitede yetim sayfa olmaz.

- Menü, alt bilgi ve site haritası sayfası ana sayfalara bağlanır.
- Sayfa yolu bağlantıları her sayfanın üstündedir.
- Platform sayfası bütün platform bölümlerine bağlanır.
- Her platform bölümü ilgili bölümlere ve ürünlere bağlanır.
- Her platform bölümüne en az üç başka sayfadan bağlantı gider.
- Teknik ayrıntı isteyen okur `corecore.dev` sitesine gönderilir.

Metin içi bağlantı şu biçimle yazılır: `[etiket](feature:kimlik)`. Ürüne bağlantı `product:kimlik`, sayfaya bağlantı `page:kimlik` biçimindedir. Hedef yayımlanmamışsa derleme durur.

Yazarlar metni derlemeden önce denetleyebilir. Komut şudur: `node scripts/check-content.mjs`. Komut bağlantıları, açıklama uzunluklarını ve dillerin bölüm sırasını denetler.

## Yapay zekâ araçları için dosyalar

Site şu dosyaları yayımlar:

1. `llms.txt` dosyası bütün sayfaları listeler. Platform sayfaları şirket sayfalarından önce gelir. Dosya ürünün bugünkü durumunu da söyler.
2. `llms-full.txt` dosyası bütün sayfaların metnini taşır.
3. Her sayfanın düz Markdown kopyası vardır. Kopya, sayfanın adresine `.md` eklenerek açılır.
4. Her dilin bir haber akışı vardır. Örneğin Türkçe akış `/tr/feed.xml` adresindedir. Akış rehberleri, haberleri ve platform sayfalarını taşır. Her sayfanın başı kendi dilinin akışını gösterir.

Site haritası `sitemap.xml` adresindedir. Haritadaki her adres gerçek değişiklik tarihini taşır. Tarih, kaydın dosyasındaki son Git değişikliğinden gelir. Derleme tarihi kullanılmaz.

Yayından sonra yayın akışı adresleri IndexNow ile bildirir. IndexNow, değişen adresleri arama motorlarına hemen haber veren bir yöntemdir.

## Metin kuralları

- Her bölümün ilk paragrafı konuyu tek başına anlatır. Örneğin paragraf "bu sistem" gibi bir sözle başlamaz.
- Karşılaştırma ve teknik değerler gerçek tabloda durur.
- Telefonda tablo yana kaymaz. Ekran 48rem genişlikten darsa tablo satırları listeye döner.
- Listede bir satıra dokununca alttan bir pencere açılır. Pencere ekranın yüzde 80'ini kaplar. Pencere satırın her bilgisini sütun adıyla gösterir.
- Uydurma müşteri, kişi, rakam ve tarih yazılmaz. Her ürün bilgisi ürün deposunda doğrulanır.
- Rakam yalnız "yayımlanabilir sayılar" listesinden gelir. Rakamın yanında sayım tarihi yazar.
- Plan fiyatları ürünün kodundaki değerlerdir. Fiyatlar aylıktır ve ABD doları ile yazılır. Ürün sahibi yayına 26 Aralık 2026 Cumartesi günü karar verdi. KDV bilgisi kaynakta yoktur. Bu yüzden sitede KDV yazmaz.

## Kurallar nasıl korunur?

Testler her kuralı denetler. Bir kural bozulursa test düşer.

Yayın akışı derlemeden sonra paketin denetim aracını çalıştırır. Araç şu durumlarda derlemeyi durdurur:

- bir arama ya da yapay zekâ botu engellidir,
- bir yerde model eğitimi yasağı yazılıdır,
- bir sayfa JavaScript olmadan gerçek içerik göstermez,
- yapısal veri geçersizdir,
- dil bağlantıları karşılıklı değildir,
- asıl adres ya da site haritası kaydı eksiktir,
- `llms.txt` dosyası eskidir,
- çerez bandı ana içerikten önce gelir.

Bundan sonra sitenin kendi denetimi çalışır. Denetim `scripts/answer-engine-check.mjs` dosyasındadır. Denetim şu durumlarda derlemeyi durdurur:

- yapısal veri geçersizdir ya da zorunlu bir bilgi eksiktir,
- bir teklifin fiyatı sayfada görünmez,
- sayfa tarihi ile kayıt dosyasının son Git değişikliği farklıdır,
- ana içerik çok kısadır ya da ana başlık yoktur,
- örnek içerik dizine açıktır ya da site haritasındadır.

Derleme durursa site yayımlanmaz.

Kuralları elle denetlemek için şu adımları izleyin:

1. Siteyi derleyin: `npm run build`
2. Paketin denetimini çalıştırın: `npx bulunabilirlik check --dist dist`
3. Sitenin denetimini çalıştırın: `node scripts/answer-engine-check.mjs dist`
4. Çerçeve testlerini çalıştırın: `npx playwright test tests/seo-framework.spec.ts tests/answer-engine.spec.ts tests/no-js.spec.ts tests/seo.spec.ts tests/indexing.spec.ts tests/table-sheet.spec.ts --project=chromium`
5. İçerik denetimini çalıştırın: `node scripts/check-content.mjs`

Çerçeve testleri `tests/seo-framework.spec.ts` dosyasındadır. Dosyadaki her test bir kuralı korur.

## Bilerek yapılmayanlar

- Sayfalarda anahtar kelime etiketi yoktur. Arama motorları bu etiketi okumaz.
- Sayfalama için `rel="next"` ve `rel="prev"` yoktur. Google bunları artık kullanmaz.
- Dublin Core etiketleri durur. Genel aramada etkileri azdır. Kütüphane ve arşiv araçları bu etiketleri okur.
- Sık sorulan soru verisi durur. Google bu veriyi 2026 yılından beri zengin sonuç olarak göstermez. Yapay zekâ yanıt araçları bu veriyi yine okuyabilir.
- Müşteri yorumu ve puan verisi yoktur. Sitede müşteri yorumu yoktur.

## Sahibin tamamlayacağı işler

Bazı bilgiler yalnız site sahibinde vardır. Bu bilgiler gelene kadar örnek olarak kalır. Liste `DEMO-ICERIK-LISTESI.md` dosyasındadır.

- Şirketin yasal adı ve adresi.
- Gerçek iletişim adresi ve form adresi.
- Ekip üyeleri ve ofisler.
- Gerçek bir açık pozisyon. Bugün onaylı açık pozisyon yoktur.
- Yatırım tutarları ve yönetim kurulu bilgileri.
- Fotoğrafların onayı.
