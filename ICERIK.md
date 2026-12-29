# İçerik rehberi

Bu dosya sitenin içeriğini nasıl değiştireceğinizi anlatır. Site üç dilde yayımlanır. Diller sırasıyla Almanca, İngilizce ve Türkçedir.

## İçerik nerede durur?

Her sayfa ya da kayıt ayrı bir dosyadır. Dosyalar `src/content` klasöründedir.

- `pages` klasöründe menüdeki sayfalar durur. Örneğin ana sayfa bu klasördedir.
- `products` klasöründe ürünler durur.
- `features` klasöründe platformun bölümleri durur. Bölümler "Plattform", "Platform" sayfasında listelenir. Her bölüm bir yeteneği şirket sahipleri için anlatır. Örneğin "Her şirket kendi alanında" bölümü böyledir.
- `services` klasöründe hizmetler durur.
- `solutions` klasöründe çözümler durur.
- `stories` klasöründe müşteri hikâyeleri durur.
- `resources` klasöründe rehberler, raporlar ve haberler durur.
- `jobs` klasöründe iş ilanları durur.

Dosyanın adı kaydın kimliğidir. Kimliği değiştirmeyin. Diğer kayıtlar bu kimlikle bağlantı kurar.

Metin içinde başka bir sayfaya bağlantı verebilirsiniz. Bağlantı şöyle yazılır: `[etiket](feature:ai-approval)`. Ürüne bağlantı `product:platform` biçimindedir. Sayfaya bağlantı `page:trust` biçimindedir. Hedef yayımlanmamışsa derleme durur.

Metni değiştirince `node scripts/check-content.mjs` komutunu çalıştırın. Komut bağlantıları, açıklama uzunluklarını ve dillerin bölüm sırasını denetler. Açıklama 70 ile 160 karakter arasında olmalıdır.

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

Bugün yalnız bir çeviri taslaktır. Bu çeviri, Aralık 2026 durum raporunun Türkçe sürümüdür. Dosya `src/content/resources/mittelstand-report.yaml` adresindedir.

## Örnek içeriği değiştirmek

Sitedeki metinlerin çoğu 25 Aralık 2026 Cuma günü gerçek içerikle değiştirildi. Her ürün bilgisi ürün deposunda doğrulandı. Rakamlar yalnız sayılabilen değerlerdir. Rakamın yanında sayım tarihi yazar.

Bazı bilgiler yalnız sizde vardır. Örneğin şirketin yasal adı, ekip üyeleri, ofisler ve yatırım tutarları böyledir. Bu içerik örnek olarak kaldı. Örnek içerik `demo: true` satırı taşır.

1. `npm run demo:report` komutunu çalıştırın.
2. Komut `DEMO-ICERIK-LISTESI.md` dosyasını yazar. Bu dosya bütün örnek maddeleri listeler.
3. Listedeki her maddeyi gerçek içerikle değiştirin.
4. Sonra o maddedeki `demo: true` satırını silin.

Taslak çevirilerdeki örnek bölümler de listededir. Fotoğraflar da listededir. Bu liste bir kilit değildir. Örnek içerik kalsa da site yayımlanır.

### Örnek içerik yayına çıkmaz

Site yalnız gerçek bilgi taşır. Bu, site sahibinin 26 Aralık 2026 Cumartesi günkü kararıdır. Arama motorları ve yapay zekâ botları yayındaki her şeyi okur. Bu yüzden derleme örnek içeriği dışarıda bırakır. Derleme şu kurallara uyar:

- `demo: true` taşıyan kaydın sayfası derlenmez. Bu kayıt site haritasında, `llms.txt` dosyasında, haber akışında, menüde ve kartlarda da görünmez.
- `demo: true` taşıyan bölüm derlenmez. Form bölümü bu kuralın dışındadır. Form adresi boşken site formun yerinde e-posta adresini gösterir.
- Bir cümle derlenmeyen bir sayfaya bağlantı veriyorsa derleme o cümleyi atar. O sayfaya giden düğme de çıkar.
- Örnek şirket bilgisi alt bilgide görünmez.
- Geliştirme sunucusu (`npm run dev`) örnek içeriği yine gösterir.

Örnek kayıtları silmeyin. Bu kayıtlar gerçek içerik için kalıptır. Gerçek bilgiyi yazıp `demo: true` satırını silince kayıt yayına çıkar. Kural `src/lib/model.mjs` dosyasındaki `withoutDemo` işlevindedir. `tests/demo-publish.spec.ts` testi derlenen dosyaları denetler.

Sitede müşteri adı yoktur. Kullanım örnekleri bir şirket türünü anlatır. Örneğin "vardiyalı çalışan bir lojistik şirketi" yazılır. Yasal metinlerde uydurma ad yoktur. Yasal yer tutucu "Musterfirma GmbH" kaynak dosyada kalır. Bu ad derlenen siteye çıkmaz.

Gerçek ürün bilgileri örnek değildir. Bu bilgiler `demo` işareti taşımaz. Örneğin ürünlerin durum etiketleri gerçektir.

Durum etiketleri üç dilde şöyledir:

- "Verfügbar", "Available" ve "Hazır" etiketi kodu ana dala birleştirilmiş ve test edilmiş parçayı gösterir.
- "In Entwicklung", "In development" ve "Geliştiriliyor" etiketi kodunun bir kısmı birleştirilmiş parçayı gösterir.
- "Geplant", "Planned" ve "Planlandı" etiketi planlanan parçayı gösterir.

Ortamlar henüz kurulmadı. Bu yüzden "Hazır" etiketi canlı kullanım anlamına gelmez. Kurulumu DevOps sorumlumuz yapacak.

## Metinlerin dili

Sayfa metinleri 25 Aralık 2026 Cuma günü yeniden yazıldı. Almanca ve İngilizce metinler açık ve kısa cümlelerle yazılır. Türkçe metinler sade Türkçe kurallarına uyar. Her cümle tek bir düşünce anlatır. Zorunlu terim ilk geçtiği yerde açıklanır. Hitap her dilde "siz" biçimindedir. Menü adları, düğmeler, form metinleri ve hata mesajları kısa kalır. Fotoğraf açıklamaları da kısa kalır.

Bu rehber ve diğer sahip rehberleri sade Türkçeyle yazılır.

## Fotoğrafları değiştirmek

Sitedeki fotoğraflar ücretsiz bir fotoğraf sitesinden indirildi. Bu site Unsplash'tir. Fotoğrafların hepsi bugün örnek içeriktir. Fotoğrafların listesi `GORSEL-KAYNAKLARI.md` dosyasındadır.

Fotoğraflar `src/assets/images` klasöründedir. Her fotoğrafın bilgisi `src/data/images.yaml` dosyasındadır. Bu bilgiye "katalog kaydı" diyoruz. Örneğin dosya adı, açıklama metni ve kaynak bu kayıttadır.

Bir sayfa fotoğrafı kimliğiyle gösterir. Kimlik, katalog kaydının adıdır. Örneğin ana sayfanın kaydında `image: home-hero` satırı vardır.

Bir fotoğrafı değiştirmek için şu adımları izleyin:

1. Yeni fotoğrafı JPEG, PNG ya da WebP biçiminde hazırlayın.
2. Fotoğrafın uzun kenarı en çok 2400 piksel olsun.
3. Fotoğrafı eski fotoğrafla aynı klasöre koyun.
4. `src/data/images.yaml` dosyasında fotoğrafın kaydını bulun.
5. `file` alanına yeni dosyanın adını yazın.
6. `alt` alanına üç dilde kısa bir açıklama yazın. Açıklama fotoğrafta ne olduğunu söyler.
7. `credit` alanına fotoğrafın kaynağını yazın. Fotoğraf sizinse `provider: own` yazın.
8. `demo: true` değerini `demo: false` yapın.
9. `npm run images:credits` komutunu çalıştırın. Bu komut `GORSEL-KAYNAKLARI.md` dosyasını yeniler.
10. Eski fotoğraf dosyasını silin.

Fotoğraf kırpılırken yüzler görünür kalmalıdır. Bunu `focus` alanı sağlar. Örneğin `50% 20%` yüzü üst tarafta tutar. İlk sayı yatay, ikinci sayı dikey konumdur.

Bir fotoğrafı olduğu gibi tutabilirsiniz. Önce fotoğrafın kaynağını ve lisansını `GORSEL-KAYNAKLARI.md` dosyasında kontrol edin. Sonra `demo: true` değerini `demo: false` yapın. `demo` satırı hiç yoksa liste fotoğrafı onaylanmamış sayar.

### Kişi fotoğrafları neden değişmeli?

Bazı fotoğraflar bir adın, bir sözün ya da bir görevin yanında durur. Örneğin ekip üyeleri ve müşteri sözleri böyledir. Bu fotoğrafların katalog kaydında `portrait: true` satırı vardır.

Bu fotoğraflardaki kişiler gerçek kişilerdir. Ama o adları taşımazlar. O sözleri de söylemediler. Fotoğrafı yanlış bir adla yayımlamak bu kişileri yanıltıcı biçimde gösterir. Fotoğraf sitelerinin kuralları da bunu yasaklar. Örneğin Pexels, kişinin bir ürünü desteklediği izlenimini yasaklar. Unsplash da aynı şeyi önerir.

Bu yüzden kişi fotoğraflarını onaylamayın. Her birini gerçek bir kişinin fotoğrafıyla değiştirin. O kişi fotoğrafın sitede kullanılmasına izin vermiş olmalıdır. Sonra kaydın `credit` alanına `provider: own` yazın. Kişi fotoğrafı ancak bundan sonra listeden çıkar.

### Fotoğraflar nasıl gösterilir?

Siteyi derlediğinizde her fotoğraf birkaç boyutta hazırlanır. Tarayıcı ekrana uyan boyutu seçer. Fotoğraflar AVIF ve WebP biçiminde gelir. Eski tarayıcılar JPEG alır.

Sayfanın üstündeki fotoğraf hemen yüklenir. Diğer fotoğraflar sayfa kaydırılınca yüklenir. Bütün fotoğraflar bu siteden gelir. Başka bir siteden fotoğraf istenmez.

## Şirket bilgilerini doldurmak

Şirket bilgileri `src/site.config.mjs` dosyasındaki `COMPANY` bölümündedir. Bu alanlarda gerçek şirket bilgisi var. Bilgi değişirse yalnız bu dosyayı değiştirin.

Künye sayfası şirketin adını, adresini, vergi bilgisini ve iletişim yollarını gösterir. Sicil ve temsilci bilgisi sitede yoktur.

Almanca konuşan ülkelerde yayın için bir künye sayfası gerekir. Almancada bu sayfaya "Impressum" denir. Künye sayfası `src/content/pages/impressum.yaml` dosyasındadır. Sayfa gerçek şirket bilgisini ve e-posta adresini gösterir. Avukat metni onayladı.

Sahip, avukatın öteki dört yasal metni de onayladığını 29 Aralık 2026 Salı günü bildirdi. Bu metinler kullanım koşulları, veri işleme sözleşmesi, alt veri işleyenler ve erişilebilirlik sayfalarıdır. Dört kayıtta da `legal_draft: false` satırı vardır. Bir metnin anlamı değişirse metni yeniden avukata gösterin.

## İş ilanları

İş ilanları `src/content/jobs` klasöründedir. İlan adı önce seviyeyi, sonra alanı ve görevi söyler. Örneğin "Kıdemli Python Backend Geliştirici" yazılır.

- Seviye `level` alanındadır. Değerler `junior`, `mid`, `senior` ve `lead` olabilir.
- İlan adına çerçeve, ürün ya da sağlayıcı adı yazmayın. İlanda da bu adları yazmayın. Gereksinimler yalnız alanı ve dili söyler. Örneğin "Python" ya da "ERP sistemleri" yazın.
- Bir ilanın adını değiştirirseniz adresi de değişir. Eski adresi `former_slugs` listesine yazın. Site eski adreste küçük bir yönlendirme sayfası üretir.

Bugün onaylı açık pozisyon yoktur. Bu, ürün sahibinin 26 Aralık 2026 Cumartesi günkü kararıdır. Bu yüzden klasördeki yedi örnek ilanın bütün dilleri `draft` durumundadır. Kariyer sayfası açık pozisyon olmadığını yazar. Bu yazı kariyer sayfasındaki `jobs` bölümünün `empty` alanındadır.

Gerçek bir pozisyon açılınca şu adımları izleyin:

1. İlanı yazın. Uydurma bilgi yazmayın.
2. İlanın `demo: true` satırını silin.
3. Hazır olan dillerde `status` alanını `published` yapın.

Örnek ilanlar iş arama sitelerine bildirilmez. Gerçek ilan sayfası arama motorları için iş ilanı bilgisini de taşır. Yayımlanmayan ilanın adresi yoktur. Eski adresleri de yönlendirme sayfası üretmez.

## Yatırımcı bilgileri

Yatırımcı şirketin adı ve adresi `src/site.config.mjs` dosyasındadır. Ad `INVESTOR_NAME`, adres `INVESTOR_URL` alanındadır. Metinlerde ad yerine `{{INVESTOR_NAME}}` yazın. Adres yerine `{{INVESTOR_URL}}` yazın.

Yatırım hikâyesi şu dosyalardadır:

- `src/content/pages/investors.yaml` dosyası yatırımcı ilişkileri sayfasıdır.
- `src/content/pages/company.yaml` dosyasında `investor` bölümü vardır.
- `src/content/pages/governance.yaml` dosyasında da `investor` bölümü vardır.
- `src/content/resources/news-investor.yaml` dosyası yatırım haberidir.

Yatırımcının adı ve projedeki rolü gerçektir. Şirket sayfasındaki `investor` bölümü ve yatırım haberi bu yüzden örnek değildir. Yatırımcı sayfasındaki tutarlar, oranlar ve kurul üyeleri örnektir. Bu bölümler `demo: true` taşır. Yatırımcı sayfasının ve kurumsal yönetim sayfasının tamamı da `demo: true` taşır. Bu iki sayfa bugün derlenmez. Gerçek bilgiyi yazınca işareti silin.

## Formların adresini girmek

Bugün form adresi boştur. Bu yüzden site hiçbir sayfada form göstermez. Site formun yerinde e-posta adresini gösterir. Adres `src/site.config.mjs` dosyasındadır. Adresi `CONTACT_CHANNELS` bölümündeki `email` alanında değiştirirsiniz.

Bazı kayıtlarda `mail` bölümü vardır. Site bu bölümdeki metni yalnız form adresi boşken gösterir. Form adresi dolunca site asıl metni gösterir.

Gerçek bir form adresiniz olunca adresi `src/site.config.mjs` dosyasına yazın. Adresi `CONTACT_CHANNELS` bölümündeki `form_endpoint` alanına yazın. Bundan sonra formlar geri gelir ve bu adrese gönderilir. Teşekkür sayfası yalnız mesaj ulaşınca açılır. Mesaj ulaşmazsa ziyaretçinin yazdıkları sayfada kalır.

Önce gizlilik bildirimindeki “E-posta ile iletişim” bölümünü değiştirin. O bölüm bugün sitede form olmadığını söyler. Bölüm değişmeden site derlenmez.

Formları `npm run test:form` komutu dener. Komut `dist-form` klasörüne ayrı bir derleme yapar. Deneme sırasında hiçbir mesaj dışarı gitmez.

### Onay kutuları

Formlardaki onay kutuları sitenin kendi tasarımıyla çizilir. Kutunun yanındaki yazının tamamı tıklanabilir. JavaScript kapalıyken de kutu çalışır.

### Konu seçimi

İletişim, destek ve etik bildirim formlarında konu bir açılır listeden seçilir. Liste sitenin kendi tasarımıyla çizilir. Tarayıcının hazır listesi kullanılmaz.

Tarayıcıda JavaScript kapalıysa liste görünmez. O zaman aynı seçenekler düğmeli bir liste olarak görünür. İki durumda da form aynı değeri taşır.

Seçenekleri `src/data/forms.mjs` dosyasında değiştirirsiniz. Seçeneklerin adları `src/i18n` klasöründeki dil dosyalarındadır.

## Çerez onayı

Bir ziyaretçi siteyi ilk kez açınca ekranın altında bir çerez kutusu açılır. Kutu ekranın yaklaşık üçte birini kaplar.

Kutuda üç düğme vardır:

- "Tümünü kabul et" düğmesi bütün çerez türlerine izin verir.
- "Tümünü reddet" düğmesi bütün çerez türlerini reddeder.
- "Ayarlar" düğmesi türleri tek tek seçmeyi sağlar.

Kabul ve ret düğmeleri aynı büyüklükte ve aynı renktedir. Avrupa veri koruma kuralları bunu ister.

Ziyaretçinin seçimi yalnız kendi tarayıcısında saklanır. Kaydın adı `site-consent` şeklindedir. Kutu 365 gün boyunca yeniden açılmaz. Süre `src/components/Consent.astro` dosyasındaki `MAX_AGE` değeridir. Tema seçiminin kaydı `corecore-theme` adını taşır. Ziyaretçi sayfanın altındaki "Çerez ayarları" bağlantısıyla seçimini değiştirebilir.

## Ölçüm araçları

Site sahibi 26 Aralık 2026 Cumartesi günü bir karar verdi. Site artık üç analiz aracıyla ölçülür:

- Google Analytics 4,
- Yandex Metrica,
- Microsoft Clarity.

Üç aracı da Google Tag Manager yükler. Kısa adı GTM'dir. Eski kural "site hiçbir analiz aracı yüklemez" idi. Bu karar eski kuralın yerine geçer.

GTM'nin kapsayıcı numarası `GTM-P7XJ6GKZ` şeklindedir. Numara yalnız `src/site.config.mjs` dosyasındaki `GTM_ID` değerindedir. Numara herkese açıktır.

Ziyaretçi “Analiz” ya da “Pazarlama” türüne izin verebilir. Site GTM'yi yalnız bu izinle yükler. Ziyaretçi karar vermediyse site GTM'yi yüklemez. Ziyaretçi iki türü de reddettiyse site GTM'yi yüklemez. Bu durumlarda site çerez de kullanmaz.

Yükleyici `src/lib/measurement.ts` dosyasındadır. Tarayıcı bu dosyayı yalnız izin gelince indirir. Yükleyici GTM'den önce Google'ın rıza modunu kurar. Rıza modu, Google araçlarına hangi izinlerin verildiğini bildirir.

Ziyaretçi izni sonra geri alabilir. O zaman yükleyici araçlara "izin yok" bilgisini gönderir. Yükleyici araçların çerezlerini de siler. Sayfa yeniden yüklenmez. Ziyaretçi izni başka bir sekmede de geri alabilir. Açık sayfa bu kararı hemen uygular.

Çerez tercihinin sürümü 2'dir. Sürüm 1 kayıtları araçlar gelmeden önce verildi. Bu yüzden site sürüm 1 kaydı olan ziyaretçiye yeniden sorar.

404 sayfasında çerez kutusu yoktur. Bu yüzden 404 sayfası GTM'yi hiç yüklemez.

Kapsayıcı 26 Aralık 2026 Cumartesi günü yayımlandı. Kapsayıcının ayarları şunlardır:

- Üç etiketin her biri `analytics_storage` iznini zorunlu tutar.
- Clarity sayfa açılınca izin bilgisini alır. Ret gelince Clarity `consent_update` olayıyla "izin yok" bilgisini alır.
- Google Analytics olay verilerini 14 ay saklar.
- Google Signals kapalıdır. Reklam hesabı bağlantıları da kapalıdır.
- Yandex Metrica'da oturum kaydı (Webvisor) kapalıdır.

Bu ayarlardan biri değişirse çerez politikasını da değiştirin. Kapsayıcıya yeni bir araç eklemeden önce çerez politikasını genişletin.

Seçim `window.consent` değerindedir. Seçim değişince `consentchange` olayı gelir. Yükleyici bu olayı dinler.

Çerez politikası `src/content/pages/cookies.yaml` dosyasındadır. Sahip, avukatın bu metni onayladığını 27 Aralık 2026 Pazar günü bildirdi. Metnin anlamı değişirse yeniden avukata gösterin. Bir test, kayıtların adını ve süresini koddan okur. Politika koddan farklı olursa test düşer.

Çerez politikası her çerezi adıyla yazar. Politika aracın şirketini, amacını ve saklama süresini de yazar. Gizlilik bildirimi üç aracı, amacı ve hukuki dayanağı yazar. Testler bu metinleri ve yükleyicinin davranışını denetler. Testlerin adresi `tests/measurement.spec.ts` dosyasıdır.

## Sosyal medya bağlantıları

Bağlantılar `src/site.config.mjs` dosyasındaki `SOCIAL_LINKS` listesindedir. Listede bugün şirketin LinkedIn ve YouTube sayfaları vardır. Site bu bağlantıları sayfanın altında gösterir. Liste boş kalırsa site bağlantıları göstermez.

Her bağlantı için platformun adını ve profil adresini yazın. Örneğin `{ platform: 'LinkedIn', url: 'https://…' }` yazın.

## Menü adları ve düğme metinleri

Menü adları ve düğme metinleri `src/i18n` klasöründedir. Her dilin ayrı bir dosyası vardır. Üç dosyada da aynı anahtarlar bulunmalıdır.

Ortak terimler `src/i18n/glossary.json` dosyasındadır. Yeni metin yazarken bu terimleri kullanın.

## Arama motorları

Site 25 Aralık 2026 Cuma günü arama motorlarına açıldı. Bu sizin kararınızdır. Kuralların tamamı `SEO-CERCEVESI.md` dosyasındadır.

Bunu `src/site.config.mjs` dosyasındaki `SEARCH_INDEXING` ayarı yönetir. Ayar bugün `true` değerindedir. Bu durumda her sayfa arama motorlarına "bu sayfayı listele" der. Teşekkür sayfası, yönlendirme sayfaları, 404 sayfası ve kök adres listelenmez.

Siteyi arama motorlarına kapatmak için şu adımları izleyin:

1. `src/site.config.mjs` dosyasını açın.
2. `SEARCH_INDEXING` satırının sonundaki `true` değerini `false` yapın.
3. Değişikliği ana dala gönderin. Yayın iş akışı siteyi yeniden yayımlar.

Ayar `true` iken yayın iş akışı bir adım daha çalıştırır. Bu adım sitenin adreslerini IndexNow hizmetine bildirir. IndexNow, değişen sayfaları arama motorlarına haber verir. Ayar `false` iken bu adım hiçbir şey göndermez.

## Renkler

Sitenin ana rengi turkuaz yeşildir. Rengin kodu `#1DB992` şeklindedir. Bu sizin 1 Aralık 2026 Salı günkü kararınızdır.

Ana renk düğmelerin dolgusudur. Düğme yazısı bu yüzden koyu renktir. Açık zeminde bağlantılar daha koyu bir yeşil kullanır. Bu ton `#0D7259` kodludur. Koyu temada bağlantılar daha açık bir yeşil kullanır. Böylece yazılar her temada kolay okunur.

Renkler `src/styles/tokens.css` dosyasındadır. Renkleri değiştirirseniz `src/data/brand-colors.mjs` dosyasını da güncelleyin. Sonra `npm run icons` komutunu çalıştırın.

### Paylaşım ve arama bilgileri

Her sayfa arama motorları ve sosyal ağlar için ek bilgi taşır. Bu bilgiyi site kendisi üretir. Sizin bir şey yazmanız gerekmez.

- Sayfa bir sosyal ağda paylaşılınca bir görsel görünür. Görsel, sayfanın kendi fotoğrafıdır. Fotoğrafı olmayan sayfalarda marka işareti görünür.
- Sayfanın başlığı, açıklaması ve tarihi kayıt dosyasından gelir. Tarihler Git geçmişinden okunur.
- `llms.txt` ve `llms-full.txt` dosyaları yapay zekâ araçları içindir. Bu dosyalar bütün sayfaları listeler.
- Uygulama simgeleri `public/icons` klasöründedir. Marka renkleri değişirse `npm run icons` komutunu çalıştırın. Renkler `src/data/brand-colors.mjs` dosyasındadır.

Puan ya da yıldız bilgisi üretilmez. Sitede müşteri yorumu yoktur.

## Hareket ve kaydırma

Sitedeki hareketler sakin ve kısadır. Yalnız konum ve saydamlık değişir. Bu yüzden sayfa düzeni kaymaz.

- Kartlardaki ve sayfa başlarındaki fotoğraflar kaydırırken çerçevenin içinde yavaşça yukarı kayar.
- Bölümler ve kartlar ekrana ilk girişte hafifçe yükselir ve belirir.
- Fare bir kartın üstüne gelince kart biraz yükselir. Kartın fotoğrafı da biraz büyür.
- Ziyaretçi "hareketi azalt" ayarını açtıysa bu hareketlerin hiçbiri çalışmaz.
- JavaScript kapalıysa bütün içerik baştan görünür.

Hareket ayarları `src/styles/motion.css` dosyasındadır.

### Fotoğraflı geniş bantlar

Bazı bölümler ekranın tamamını kaplayan bir fotoğrafla gelir. Fotoğrafın üstünde koyu bir katman, bir başlık, kısa bir metin ve bir düğme vardır. Fotoğraf kaydırırken sayfadan daha yavaş hareket eder.

Bu bantlar şu sayfalarda vardır:

- Ana sayfada bir bant vardır. Platform sayfasında da bir bant vardır.
- Şirket sayfasında iki bant vardır.
- Ürünler, hizmetler, çözümler, müşteri hikâyeleri, kaynaklar, haberler, kariyer, yatırımcı ilişkileri, güven merkezi, iş ortaklığı, sorumluluk, kurumsal yönetim, tedarikçiler ve destek sayfalarında birer bant vardır.
- İletişim, etik bildirim, erişilebilirlik, yasal sayfalar, site haritası ve teşekkür sayfasında bant yoktur. Bu sayfalar bir işi bitirmek için açılır. Bant okuru bu işten uzaklaştırır.
- Bütün ayrıntı sayfaları bir bantla biter. Örneğin ürün, hizmet, çözüm, müşteri hikâyesi, kaynak, haber ve iş ilanı sayfaları böyledir.

Bant bir sayfa kaydında `layout: band` bölümüdür. Bölümün `image` alanı fotoğrafı seçer. `align` alanı metnin yerini seçer. Değerler `start`, `end`, `center` ve `split` olabilir. `split` değeri yanına kısa bir rakam ya da bir söz koyar.

Aynı fotoğrafı bir sayfada iki kez kullanmayın.

### Kaydırırken yerinde kalan parçalar

Geniş ekranlarda bazı parçalar okurken görünür kalır. Telefonda bu parçalar normal akışta durur.

Denetlenen sayfalar ve parçalar şunlardır:

- Kaynak, haber, müşteri hikâyesi, ürün, hizmet, çözüm ve iş ilanı sayfalarında yan sütun yerinde kalır. Yan sütunda "Bu sayfada" listesi ve iletişim düğmesi vardır.
- Yasal sayfalarda da aynı yan sütun vardır. Örneğin çerez politikası ve gizlilik bildirimi böyledir.
- Bu uzun sayfalarda pencerenin üstünde ince bir okuma çubuğu vardır. Çubuk ne kadar okunduğunu gösterir.
- Sık sorulan sorular bölümünde başlık, sorular kayarken yerinde kalır.

Şu yerlerde yerinde kalan bir parça kullanılmadı:

- Ürünler sayfasındaki fiyat bölümü kısadır. Bu yüzden plan kartları normal akışta durur.
- Liste sayfalarında kartlar ızgara biçimindedir. Yan sütun yoktur.
