# corecore.app

Bu depo corecore tanıtım sitesinin kaynak kodudur. Site, şirket sahipleri ve bilgi işlem yöneticileri içindir.

Site üç dilde yayımlanır. Diller sırasıyla Almanca, İngilizce ve Türkçedir. Almanca ilk dildir.

Sitedeki metinler ürünün gerçek özelliklerini anlatır. Her bilgi ürün deposunda doğrulandı. Bazı bilgiler yalnız site sahibinde vardır. Örneğin şirketin yasal adı, ekip üyeleri ve ofisler böyledir. Bu bilgiler gelene kadar örnek olarak kalır. Nasıl değiştirileceği `ICERIK.md` dosyasında anlatılır.

## Site nerede yayımlanır?

Site GitHub Pages üzerinde, kendi alan adında yayımlanır. Adres şudur: https://corecore.app/

Alan adı GitHub depo ayarlarında tanımlıdır. Bu yüzden derleme `CNAME` dosyası yazmaz. Site alan adının kökündedir. Derleme bunun için `SITE_URL=https://corecore.app` ve `SITE_BASE=/` değerlerini kullanır. Bu değerler `src/site.config.mjs` dosyasında varsayılandır.

Kök adres ziyaretçiyi Almanca ana sayfaya gönderir. GitHub Pages kalıcı yönlendirme (301) yapamaz. Bu yüzden kök sayfa tarayıcıyı yönlendirir.

Site 25 Aralık 2026 Cuma günü arama motorlarına açıldı. Bunu `src/site.config.mjs` dosyasındaki `SEARCH_INDEXING` ayarı yönetir. Bulunabilirlik kuralları `SEO-CERCEVESI.md` dosyasındadır.

Adreslerin sonunda eğik çizgi yoktur. Örneğin `/de/produkte` adresini `de/produkte.html` dosyası karşılar.

Bazı sayfaların aynı adla bir klasörü de vardır. Örneğin `de.html` dosyasının yanında `de/` klasörü vardır. GitHub Pages bu durumda adresi `/de/` adresine yönlendirebilir. Bu yüzden derleme, böyle her sayfanın aynı kopyasını `de/index.html` olarak da yazar. Kopyalar site haritasında yer almaz.

## Siteyi kendi bilgisayarınızda açma

Node.js 24 gerekir. Komutları sırayla çalıştırın:

1. Paketleri kurun: `npm ci`
2. Siteyi derleyin: `npm run build`
3. Derlenen siteyi açın: `npm run preview`

`npm run build` iki çıktı üretir. `dist` klasörü yayımlanacak sitedir. `dist-pseudo` klasörü yalnız testler içindir. Bu klasörde bütün arayüz metinleri yüzde 40 uzatılır.

## Testler

Testler Playwright ile çalışır. Chromium ve WebKit tarayıcıları kullanılır.

1. Tarayıcıları kurun: `npx playwright install chromium webkit`
2. Siteyi derleyin: `npm run build`
3. Testleri çalıştırın: `npx playwright test --project=chromium --project=webkit --workers=2`

Metni derlemeden önce denetlemek için `node scripts/check-content.mjs` komutunu çalıştırın. Komut bağlantıları, açıklama uzunluklarını ve dillerin bölüm sırasını denetler.

Testler 4341 ve 4342 numaralı bağlantı noktalarını kullanır. Bu noktalar doluysa `PW_PORT` ile başka numara verin.

## Fotoğraflar

Fotoğraflar `src/assets/images` klasöründedir. Her fotoğrafın bilgisi `src/data/images.yaml` dosyasındadır. Fotoğrafların kaynağı ve lisansı `GORSEL-KAYNAKLARI.md` dosyasındadır. Bu dosyayı `npm run images:credits` komutu üretir.

Derleme her fotoğrafı birkaç genişlikte hazırlar. Biçimler AVIF ve WebP'dir. Eski tarayıcılar JPEG alır. Sayfanın üst fotoğrafı hemen yüklenir. Diğer fotoğraflar kaydırınca yüklenir. Fotoğraflar yalnız bu siteden gelir.

## Ağ bütçesi

Testler ilk görünümde inen dosyaları ölçer. Ölçüm temiz bir tarayıcıyla yapılır. HTML, CSS ve JavaScript gzip ile sıkıştırılmış boyutla ölçülür. Yazı tipleri ve fotoğraflar aktarılan boyutla ölçülür.

Bütçe şöyledir:

- JavaScript en çok 10 KB olabilir.
- CSS en çok 30 KB olabilir.
- Yazı tipleri en çok 90 KB olabilir.
- HTML en çok 40 KB olabilir.
- İlk görünümdeki fotoğraflar 390 piksel genişlikte en çok 200 KB olabilir.
- İlk görünümdeki fotoğraflar 1366 piksel genişlikte en çok 400 KB olabilir.
- Tek bir fotoğraf dosyası en çok 250 KB olabilir.

Fotoğraf bütçesi gerçek cihaz yoğunluğuyla da ölçülür. Telefon için 3 kat, dizüstü bilgisayar için 2 kat yoğunluk kullanılır.

Son ölçüm 1 Aralık 2026 Salı günü Chromium ile yapıldı. Sonuçlar şöyledir:

- Ana sayfa `/de`: HTML 11,8 KB, CSS 6,2 KB, JavaScript 1,2 KB, yazı tipi 47,1 KB.
- Ürünler `/de/produkte`: HTML 5,8 KB, CSS 6,2 KB, JavaScript 1,2 KB, yazı tipi 32,3 KB.
- Güven merkezi `/de/trust-center`: HTML 8,3 KB, CSS 6,2 KB, JavaScript 1,2 KB, yazı tipi 47,1 KB.

Fotoğrafların ilk görünüm ölçümü şöyledir:

- 390 piksel ve 3 kat yoğunlukta en çok 126 KB indi. Bu sayfa bir müşteri hikâyesidir.
- 1366 piksel ve 2 kat yoğunlukta en çok 95 KB indi.
- En büyük fotoğraf dosyası 48,6 KB oldu.

Sayfanın tamamı kaydırılınca en çok 374 KB fotoğraf indi. Bu ölçüm 390 piksel ve 3 kat yoğunlukta ürün sayfasında yapıldı.

## Arama, paylaşım ve makine dosyaları

Her sayfa arama motorları ve sosyal ağlar için bilgi taşır. Bu bilgiler Open Graph, X kartı, schema.org JSON-LD ve Dublin Core etiketleridir. Değerler sayfanın kendi kaydından gelir.

Derleme sitenin köküne şu dosyaları da yazar:

- `sitemap.xml` ve `sitemap.txt` dosyaları yayımlanan bütün sayfaları listeler. Bu iki dosyayı ortak `bulunabilirlik` paketi derlemeden sonra yazar. Ayarlar `bulunabilirlik.config.mjs` dosyasındadır. Eksik ya da bozuk bir sayfa derlemeyi durdurur.
- Her sayfanın düz Markdown kopyası vardır. Kopya, sayfanın adresine `.md` eklenerek açılır. Bu kopyaları da paket yazar.
- `robots.txt` bütün botlara izin verir. Arama botları ve model eğitimi için veri toplayan botlar siteyi okuyabilir.
- Her dilin bir haber akışı vardır. Örneğin Türkçe akış `tr/feed.xml` adresindedir. Akış rehberleri, haberleri ve platform sayfalarını taşır.
- `ai.txt` ve `.well-known/tdmrep.json` dosyaları bir izin bildirir. Şirketin kendi içeriği model eğitiminde kullanılabilir. Başkalarına ait fotoğraflar kendi lisanslarıyla kalır.
- `llms.txt` ve `llms-full.txt` yapay zekâ araçları içindir.
- `humans.txt` ekibi, kullanılan araçları ve fotoğraf kaynaklarını anlatır.
- `.well-known/security.txt` güvenlik açığı bildirme yolunu gösterir.
- IndexNow anahtar dosyası da köktedir. Yayın iş akışı adresleri IndexNow hizmetine bildirir. Arama ayarı kapalıysa bildirim yapılmaz.

Sayfa tarihleri Git geçmişinden okunur. Bu yüzden iş akışı depoyu bütün geçmişiyle indirir.

Sayfanın değişiklik tarihi, kayıt dosyasının son Git değişikliğidir. Yeni bir kaydı yayından önce commit edin. Yayın akışında Git geçmişi olmayan kayıt derlemeyi durdurur. Kendi bilgisayarınızda derleme yalnız bir uyarı yazar.

Yayın akışı paketin denetiminden sonra sitenin kendi denetimini çalıştırır. Komut şudur: `node scripts/answer-engine-check.mjs dist`. Kurallar `SEO-CERCEVESI.md` dosyasındadır.

## Örnek içerik listesi

`npm run demo:report` komutu örnek içeriğin listesini `DEMO-ICERIK-LISTESI.md` dosyasına yazar. Liste sahibin düzenleme listesidir. Liste yayını durdurmaz.

## Yayın

`main` dalına her gönderimde iş akışı çalışır. İş akışı paketleri kurar, siteyi derler ve testleri çalıştırır. Testler geçerse `dist` klasörü GitHub Pages'e yüklenir.

## Ürün adı ve adresler

Ürün adı, site adresleri ve depo bağlantıları tek bir dosyadadır: `src/site.config.mjs`. Sayfalar ve içerik bu değerleri o dosyadan okur.

## Lisans

Sitenin kodu MIT lisansıyla açıktır. Ayrıntılar `LICENSE` dosyasındadır.

Yazı tipleri SIL Open Font License 1.1 lisanslıdır. Outfit ve JetBrains Mono kullanılır.

MIT lisansı sitenin kodunu kapsar. Yapay zekâ modelleri kendi metinlerimizi, görsellerimizi ve logolarımızı okuyabilir. Modeller bunlardan alıntı yapabilir ve bunlarla eğitilebilir. Başkalarına ait fotoğraflar kendi lisanslarıyla kalır. Örneğin Unsplash fotoğrafları böyledir. Kaynaklar `GORSEL-KAYNAKLARI.md` dosyasındadır.
