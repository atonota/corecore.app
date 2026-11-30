# İçerik rehberi

Bu dosya sitenin içeriğini nasıl değiştireceğinizi anlatır. Site üç dilde yayımlanır. Diller sırasıyla Almanca, İngilizce ve Türkçedir.

## İçerik nerede durur?

Her sayfa ya da kayıt ayrı bir dosyadır. Dosyalar `src/content` klasöründedir.

- `pages` klasöründe menüdeki sayfalar durur. Örneğin ana sayfa bu klasördedir.
- `products` klasöründe ürünler durur.
- `services` klasöründe hizmetler durur.
- `solutions` klasöründe çözümler durur.
- `stories` klasöründe müşteri hikâyeleri durur.
- `resources` klasöründe rehberler, raporlar ve haberler durur.
- `jobs` klasöründe iş ilanları durur.

Dosyanın adı kaydın kimliğidir. Kimliği değiştirmeyin. Diğer kayıtlar bu kimlikle bağlantı kurar.

## Bir kayıt nasıl görünür?

Her kaydın `translations` bölümü vardır. Bu bölümde her dil için ayrı bir blok bulunur. Bloklar `de-DE`, `en-GB` ve `tr-TR` adını taşır.

Her blokta şu alanlar vardır:

- `title` alanı başlığı taşır.
- `summary` alanı kısa açıklamayı taşır.
- `body` alanı ana metni taşır.
- `slug` alanı adresin son parçasını taşır. Bu alanda yalnız küçük harf, rakam ve tire kullanın.
- `status` alanı `published` ya da `draft` değerini alır.

Metinde ürün adını elle yazmayın. Bunun yerine `{{PRODUCT_NAME}}` yazın. Site bu işareti ayar dosyasındaki adla değiştirir.

## Yeni bir kayıt eklemek

1. Aynı klasördeki bir dosyayı kopyalayın.
2. Dosyaya yeni bir ad verin.
3. Dosyadaki `id` alanına da aynı adı yazın.
4. Üç dildeki metinleri yazın.
5. Hazır olan dillerde `status` alanını `published` yapın.
6. `npm run build` komutuyla siteyi derleyin.

Derleme bir hata verirse hata mesajı dosyanın adını gösterir. Örneğin eksik bir alanı söyler.

## Bir çeviriyi yayımlamak

Bir dilin metni bitince o dilin `status` alanını `published` yapın. Metin bitmediyse alanı `draft` bırakın.

Taslak bir dil menüde görünmez. Site haritasında da görünmez. Dil seçicide bu dil "Henüz mevcut değil" notuyla görünür.

Bugün yalnız bir çeviri taslaktır. Bu çeviri, orta ölçekli şirketler raporunun Türkçe sürümüdür. Dosya `src/content/resources/mittelstand-report.yaml` adresindedir.

## Örnek içeriği değiştirmek

Sitedeki birçok metin örnektir. Örneğin müşteri adları, kişiler, rakamlar ve fiyatlar örnektir. Örnek içerik `demo: true` satırı taşır.

1. `npm run demo:report` komutunu çalıştırın.
2. Komut `DEMO-ICERIK-LISTESI.md` dosyasını yazar. Bu dosya bütün örnek maddeleri listeler.
3. Listedeki her maddeyi gerçek içerikle değiştirin.
4. Sonra o maddedeki `demo: true` satırını silin.

Listedeki madde sayısı, yayın kontrolünün bulduğu sorun sayısına eşittir. Taslak çevirilerdeki örnek bölümler de listededir.

Uydurma şirket adlarının sonunda "(Demo)" yazar. Örneğin "Postwerk Mail GmbH (Demo)" yazar. Yasal yer tutucu "Musterfirma GmbH" ise olduğu gibi kalır.

Gerçek ürün bilgileri örnek değildir. Bu bilgiler `demo` işareti taşımaz. Örneğin ürünlerin durum etiketleri gerçektir.

Durum etiketleri üç dilde şöyledir:

- "Verfügbar", "Available" ve "Hazır" etiketi kodu yazılmış ve test edilmiş parçayı gösterir.
- "In Entwicklung", "In development" ve "Geliştiriliyor" etiketi üzerinde çalışılan parçayı gösterir.
- "Geplant", "Planned" ve "Planlandı" etiketi planlanan parçayı gösterir.

## Şirket bilgilerini doldurmak

Şirket bilgileri `src/site.config.mjs` dosyasındaki `COMPANY` bölümündedir. Bugün bu alanlarda örnek değerler var.

1. Şirketin yasal adını yazın.
2. Kayıtlı adresi yazın.
3. Sicil numarasını yazın.
4. `demo: true` satırını silin.

Almanca konuşan ülkelerde yayın için bir künye sayfası gerekir. Almancada bu sayfaya "Impressum" denir. Künye sayfası `src/content/pages/impressum.yaml` dosyasındadır. Bu sayfayı yayından önce gerçek bilgilerle doldurun.

## Formların adresini girmek

Formlar bugün hiçbir şey göndermez. Gönder düğmesi yalnız teşekkür sayfasını açar.

Gerçek bir form adresiniz olunca adresi `src/site.config.mjs` dosyasına yazın. Adresi `CONTACT_CHANNELS` bölümündeki `form_endpoint` alanına yazın. Sonra aynı bölümdeki `demo: true` satırını silin. Bundan sonra formlar bu adrese gönderilir.

## Sosyal medya bağlantıları

Bağlantılar `src/site.config.mjs` dosyasındaki `SOCIAL_LINKS` listesindedir. Liste bugün boştur. Boş liste hata değildir. Bu durumda site bağlantıları göstermez.

Her bağlantı için platformun adını ve profil adresini yazın. Örneğin `{ platform: 'LinkedIn', url: 'https://…' }` yazın.

## Menü adları ve düğme metinleri

Menü adları ve düğme metinleri `src/i18n` klasöründedir. Her dilin ayrı bir dosyası vardır. Üç dosyada da aynı anahtarlar bulunmalıdır.

Ortak terimler `src/i18n/glossary.json` dosyasındadır. Yeni metin yazarken bu terimleri kullanın.

## Yayından önce son kontrol

`npm run check:publish` komutunu çalıştırın. Bu komut üç durumda hata verir:

- Örnek içerik kaldıysa.
- Form adresi boşsa.
- Şirket bilgileri eksikse.

Yayın iş akışı bu komutu kendisi de çalıştırır. Komut hata verirse site yayımlanmaz.
