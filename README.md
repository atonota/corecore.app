# corecore.app

Bu depo corecore tanıtım sitesinin kaynak kodudur. Site, işletme sahipleri ve bilgi işlem yöneticileri içindir.

corecore henüz kullanıma açık değil. Site, ürünün bugünkü durumunu dürüstçe anlatır.

## Site nerede yayımlanır?

Site GitHub Pages üzerinde yayımlanacak. Adres şudur: https://atonota.github.io/corecore.app/

## Siteyi kendi bilgisayarınızda açma

Node.js 24 gerekir. Komutları sırayla çalıştırın:

1. Paketleri kurun: `npm ci`
2. Siteyi derleyin: `npm run build`
3. Derlenen siteyi açın: `npm run preview`

## Testler

Testler Playwright ile çalışır. Chromium ve WebKit tarayıcıları kullanılır.

1. Tarayıcıları kurun: `npx playwright install chromium webkit`
2. Siteyi derleyin: `npm run build`
3. Testleri çalıştırın: `npx playwright test --workers=1`

4341 numaralı bağlantı noktası doluysa `PW_PORT` değişkeniyle başka bir numara verin.

## Ürün adı ve adresler

Ürün adı, site adresleri ve depo bağlantıları tek bir dosyadadır: `src/site.config.mjs`. Sayfalar bu değerleri o dosyadan okur.

## Lisans

Sitenin kodu MIT lisansıyla açıktır. Ayrıntılar `LICENSE` dosyasındadır.

Yazı tipleri SIL Open Font License 1.1 lisanslıdır. Outfit ve JetBrains Mono kullanılır.
