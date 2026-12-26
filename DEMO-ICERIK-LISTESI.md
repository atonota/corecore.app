# Demo içerik listesi

Bu dosyayı `npm run demo:report` komutu üretir. Elle düzenlemeyin.

Listedeki her madde örnek içeriktir ya da boş bir ayardır. Yayından önce her maddeyi gerçek içerikle doldurun. Sonra o maddedeki `demo: true` satırını silin.

Taslak çevirilerdeki örnek bölümler de listededir.

## Site ayarları

- Form adresi (`form_endpoint`) boş. Formlar hiçbir şey göndermez. Dosya: `src/site.config.mjs`
- Şirketin MERSİS numarası boş. Künye bu satırı göstermez. Dosya: `src/site.config.mjs`
- Şirketin ticaret sicil numarası boş. Künye bu satırı göstermez. Dosya: `src/site.config.mjs`
- Şirketi temsil eden kişilerin adları boş. Künye bu satırı göstermez. Dosya: `src/site.config.mjs`
- İçerikten sorumlu kişinin adı boş. Künye bu satırı göstermez. Dosya: `src/site.config.mjs`
- E-posta adresi boş. Site hiçbir sayfada e-posta adresi göstermez. Dosya: `src/site.config.mjs`
- Telefon numarası boş. Site hiçbir sayfada telefon numarası göstermez. Dosya: `src/site.config.mjs`

Sosyal medya bağlantısı yok. Bu bir hata değildir. Site bağlantıları gizler.

## Bütünüyle örnek kayıtlar

- **Lieferanten: Verlässlichkeit auf beiden Seiten** kaydının tamamı örnektir. Dosya: `src/content/pages/suppliers.yaml`
- **Senior Python-Backend-Entwickler (m/w/d)** kaydının tamamı örnektir. Dosya: `src/content/jobs/backend.yaml`
- **Mid-Level Customer Success Manager (Türkei) (m/w/d)** kaydının tamamı örnektir. Dosya: `src/content/jobs/customer-success.yaml`
- **Mid-Level Product Designer (m/w/d)** kaydının tamamı örnektir. Dosya: `src/content/jobs/design.yaml`
- **Junior Frontend-Entwickler (m/w/d)** kaydının tamamı örnektir. Dosya: `src/content/jobs/frontend.yaml`
- **Mid-Level Full-Stack-Entwickler (Python, TypeScript) (m/w/d)** kaydının tamamı örnektir. Dosya: `src/content/jobs/fullstack.yaml`
- **Senior DevOps Engineer (m/w/d)** kaydının tamamı örnektir. Dosya: `src/content/jobs/platform-operations.yaml`
- **Mid-Level Technical Writer (m/w/d)** kaydının tamamı örnektir. Dosya: `src/content/jobs/technical-writing.yaml`

## Fotoğraflar

Bütün fotoğraflar ücretsiz kaynaklardan indirildi. Kaynaklar `GORSEL-KAYNAKLARI.md` dosyasındadır. Her fotoğraf yayından önce onay ister. Fotoğrafı onaylamak için `src/data/images.yaml` dosyasında `demo: true` satırını `demo: false` yapın.

Kişi fotoğrafları ayrıca önemlidir. Bu fotoğraflar bir ad, söz ya da görev yanında durur. Fotoğraftaki kişi o sözü söylemedi. Bu fotoğrafları onaylayamazsınız. Gerçek ve izin veren bir kişinin fotoğrafıyla değiştirin. Sonra kaydın `credit` alanına `provider: own` yazın. Fotoğraf ancak bundan sonra bu listeden çıkar.


## Örnek bölümler: de-DE

- **Sprechen wir miteinander** sayfasındaki **Ihre Anfrage** bölümü örnektir. Dosya: `src/content/pages/contact.yaml`, bölüm: `formular`
- **Hinweisgebersystem** sayfasındaki **Hinweis abgeben** bölümü örnektir. Dosya: `src/content/pages/speak_up.yaml`, bölüm: `meldung`
- **Lieferanten: Verlässlichkeit auf beiden Seiten** sayfasındaki **Ablauf der Aufnahme** bölümü örnektir. Dosya: `src/content/pages/suppliers.yaml`, bölüm: `aufnahme`
- **Support: Wege von heute und Support-Zugang im Produkt** sayfasındaki **Support-Anfrage senden** bölümü örnektir. Dosya: `src/content/pages/support.yaml`, bölüm: `anfrage`
- **Senior Python-Backend-Entwickler (m/w/d)** sayfasındaki **Jetzt bewerben** bölümü örnektir. Bu çeviri taslaktır. Dosya: `src/content/jobs/backend.yaml`, bölüm: `bewerbung`
- **Mid-Level Customer Success Manager (Türkei) (m/w/d)** sayfasındaki **Jetzt bewerben** bölümü örnektir. Bu çeviri taslaktır. Dosya: `src/content/jobs/customer-success.yaml`, bölüm: `bewerbung`
- **Mid-Level Product Designer (m/w/d)** sayfasındaki **Jetzt bewerben** bölümü örnektir. Bu çeviri taslaktır. Dosya: `src/content/jobs/design.yaml`, bölüm: `bewerbung`
- **Junior Frontend-Entwickler (m/w/d)** sayfasındaki **Jetzt bewerben** bölümü örnektir. Bu çeviri taslaktır. Dosya: `src/content/jobs/frontend.yaml`, bölüm: `bewerbung`
- **Mid-Level Full-Stack-Entwickler (Python, TypeScript) (m/w/d)** sayfasındaki **Jetzt bewerben** bölümü örnektir. Bu çeviri taslaktır. Dosya: `src/content/jobs/fullstack.yaml`, bölüm: `bewerbung`
- **Senior DevOps Engineer (m/w/d)** sayfasındaki **Jetzt bewerben** bölümü örnektir. Bu çeviri taslaktır. Dosya: `src/content/jobs/platform-operations.yaml`, bölüm: `bewerbung`
- **Mid-Level Technical Writer (m/w/d)** sayfasındaki **Jetzt bewerben** bölümü örnektir. Bu çeviri taslaktır. Dosya: `src/content/jobs/technical-writing.yaml`, bölüm: `bewerbung`

## Örnek bölümler: en-GB

- **Let's talk** sayfasındaki **Your enquiry** bölümü örnektir. Dosya: `src/content/pages/contact.yaml`, bölüm: `formular`
- **Speak up** sayfasındaki **Make a report** bölümü örnektir. Dosya: `src/content/pages/speak_up.yaml`, bölüm: `meldung`
- **Suppliers: reliability on both sides** sayfasındaki **How onboarding works** bölümü örnektir. Dosya: `src/content/pages/suppliers.yaml`, bölüm: `aufnahme`
- **Support: channels today and support access in the product** sayfasındaki **Send a support request** bölümü örnektir. Dosya: `src/content/pages/support.yaml`, bölüm: `anfrage`
- **Senior Python Backend Developer** sayfasındaki **Apply now** bölümü örnektir. Bu çeviri taslaktır. Dosya: `src/content/jobs/backend.yaml`, bölüm: `bewerbung`
- **Mid-level Customer Success Manager (Türkiye)** sayfasındaki **Apply now** bölümü örnektir. Bu çeviri taslaktır. Dosya: `src/content/jobs/customer-success.yaml`, bölüm: `bewerbung`
- **Mid-level Product Designer** sayfasındaki **Apply now** bölümü örnektir. Bu çeviri taslaktır. Dosya: `src/content/jobs/design.yaml`, bölüm: `bewerbung`
- **Junior Frontend Developer** sayfasındaki **Apply now** bölümü örnektir. Bu çeviri taslaktır. Dosya: `src/content/jobs/frontend.yaml`, bölüm: `bewerbung`
- **Mid-level Full-stack Developer (Python, TypeScript)** sayfasındaki **Apply now** bölümü örnektir. Bu çeviri taslaktır. Dosya: `src/content/jobs/fullstack.yaml`, bölüm: `bewerbung`
- **Senior DevOps Engineer** sayfasındaki **Apply now** bölümü örnektir. Bu çeviri taslaktır. Dosya: `src/content/jobs/platform-operations.yaml`, bölüm: `bewerbung`
- **Mid-level Technical Writer** sayfasındaki **Apply now** bölümü örnektir. Bu çeviri taslaktır. Dosya: `src/content/jobs/technical-writing.yaml`, bölüm: `bewerbung`

## Örnek bölümler: tr-TR

- **Gelin, konuşalım** sayfasındaki **Talebiniz** bölümü örnektir. Dosya: `src/content/pages/contact.yaml`, bölüm: `formular`
- **Etik bildirim** sayfasındaki **Bildirimde bulunun** bölümü örnektir. Dosya: `src/content/pages/speak_up.yaml`, bölüm: `meldung`
- **Tedarikçiler: iki yönlü güven** sayfasındaki **Kabul süreci** bölümü örnektir. Dosya: `src/content/pages/suppliers.yaml`, bölüm: `aufnahme`
- **Destek yolları ve üründe destek erişimi** sayfasındaki **Destek talebi gönderin** bölümü örnektir. Dosya: `src/content/pages/support.yaml`, bölüm: `anfrage`
- **Kıdemli Python Backend Geliştirici** sayfasındaki **Hemen başvurun** bölümü örnektir. Bu çeviri taslaktır. Dosya: `src/content/jobs/backend.yaml`, bölüm: `bewerbung`
- **Mid-Level Customer Success Yöneticisi (Türkiye)** sayfasındaki **Hemen başvurun** bölümü örnektir. Bu çeviri taslaktır. Dosya: `src/content/jobs/customer-success.yaml`, bölüm: `bewerbung`
- **Mid-Level Ürün Tasarımcısı** sayfasındaki **Hemen başvurun** bölümü örnektir. Bu çeviri taslaktır. Dosya: `src/content/jobs/design.yaml`, bölüm: `bewerbung`
- **Junior Frontend Geliştirici** sayfasındaki **Hemen başvurun** bölümü örnektir. Bu çeviri taslaktır. Dosya: `src/content/jobs/frontend.yaml`, bölüm: `bewerbung`
- **Mid-Level Full-stack Geliştirici (Python, TypeScript)** sayfasındaki **Hemen başvurun** bölümü örnektir. Bu çeviri taslaktır. Dosya: `src/content/jobs/fullstack.yaml`, bölüm: `bewerbung`
- **Kıdemli DevOps Mühendisi** sayfasındaki **Hemen başvurun** bölümü örnektir. Bu çeviri taslaktır. Dosya: `src/content/jobs/platform-operations.yaml`, bölüm: `bewerbung`
- **Mid-Level Teknik Yazar** sayfasındaki **Hemen başvurun** bölümü örnektir. Bu çeviri taslaktır. Dosya: `src/content/jobs/technical-writing.yaml`, bölüm: `bewerbung`

## Örnek bölümler: ru-RU

- **Давайте поговорим** sayfasındaki **Ваше обращение** bölümü örnektir. Dosya: `src/content/pages/contact.yaml`, bölüm: `formular`
- **Сообщить о нарушении** sayfasındaki **Отправить сообщение** bölümü örnektir. Dosya: `src/content/pages/speak_up.yaml`, bölüm: `meldung`
- **Поставщикам: надёжность с обеих сторон** sayfasındaki **Как начинается сотрудничество** bölümü örnektir. Dosya: `src/content/pages/suppliers.yaml`, bölüm: `aufnahme`
- **Поддержка: каналы связи сегодня и доступ поддержки в продукте** sayfasındaki **Отправить запрос в поддержку** bölümü örnektir. Dosya: `src/content/pages/support.yaml`, bölüm: `anfrage`
- **Senior Python Backend-разработчик** sayfasındaki **Откликнуться** bölümü örnektir. Bu çeviri taslaktır. Dosya: `src/content/jobs/backend.yaml`, bölüm: `bewerbung`
- **Middle менеджер по работе с клиентами (Турция)** sayfasındaki **Откликнуться** bölümü örnektir. Bu çeviri taslaktır. Dosya: `src/content/jobs/customer-success.yaml`, bölüm: `bewerbung`
- **Middle дизайнер продукта** sayfasındaki **Откликнуться** bölümü örnektir. Bu çeviri taslaktır. Dosya: `src/content/jobs/design.yaml`, bölüm: `bewerbung`
- **Junior Frontend-разработчик** sayfasındaki **Откликнуться** bölümü örnektir. Bu çeviri taslaktır. Dosya: `src/content/jobs/frontend.yaml`, bölüm: `bewerbung`
- **Middle Full-stack-разработчик (Python, TypeScript)** sayfasındaki **Откликнуться** bölümü örnektir. Bu çeviri taslaktır. Dosya: `src/content/jobs/fullstack.yaml`, bölüm: `bewerbung`
- **Senior DevOps-инженер** sayfasındaki **Откликнуться** bölümü örnektir. Bu çeviri taslaktır. Dosya: `src/content/jobs/platform-operations.yaml`, bölüm: `bewerbung`
- **Middle технический писатель** sayfasındaki **Откликнуться** bölümü örnektir. Bu çeviri taslaktır. Dosya: `src/content/jobs/technical-writing.yaml`, bölüm: `bewerbung`

Toplam: 59 madde.
