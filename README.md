# corecore.app

Bu depo corecore tanıtım sitesinin kaynak kodudur. Site, şirket sahipleri ve bilgi işlem yöneticileri içindir.

Site üç dilde yayımlanır. Diller sırasıyla Almanca, İngilizce ve Türkçedir. Almanca ilk dildir.

Sitedeki birçok metin örnek içeriktir. Yayından önce bu içerik gerçek içerikle değiştirilmelidir. Nasıl yapılacağı `ICERIK.md` dosyasında anlatılır.

## Site nerede yayımlanır?

Site GitHub Pages üzerinde yayımlanacak. Adres şudur: https://atonota.github.io/corecore.app/

Kök adres ziyaretçiyi Almanca ana sayfaya gönderir. GitHub Pages kalıcı yönlendirme (301) yapamaz. Bu yüzden kök sayfa tarayıcıyı yönlendirir. Gerçek 301 yönlendirmesi için ileride kendi alan adının sunucusu ya da bir ara sunucu gerekir.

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
3. Testleri çalıştırın: `npx playwright test --workers=1`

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

## Yayın öncesi kontrol

- `npm run demo:report` komutu örnek içeriğin listesini `DEMO-ICERIK-LISTESI.md` dosyasına yazar.
- `npm run check:publish` komutu örnek içerik kaldığında hata verir. Form adresi ya da şirket bilgileri boşsa da hata verir.

Yayın iş akışı bu kontrolü GitHub Pages adımından önce çalıştırır.

## Ürün adı ve adresler

Ürün adı, site adresleri ve depo bağlantıları tek bir dosyadadır: `src/site.config.mjs`. Sayfalar ve içerik bu değerleri o dosyadan okur.

## Lisans

Sitenin kodu MIT lisansıyla açıktır. Ayrıntılar `LICENSE` dosyasındadır.

Yazı tipleri SIL Open Font License 1.1 lisanslıdır. Outfit ve JetBrains Mono kullanılır.
