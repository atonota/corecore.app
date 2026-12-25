# Demo içerik listesi

Bu dosyayı `npm run demo:report` komutu üretir. Elle düzenlemeyin.

Listedeki her madde örnek içeriktir ya da boş bir ayardır. Yayından önce her maddeyi gerçek içerikle doldurun. Sonra o maddedeki `demo: true` satırını silin.

Taslak çevirilerdeki örnek bölümler de listededir.

## Site ayarları

- Şirket bilgileri (`COMPANY`) örnek değerler taşıyor. Dosya: `src/site.config.mjs`
- İletişim kanalları (`CONTACT_CHANNELS`) örnek değerler taşıyor. Dosya: `src/site.config.mjs`
- Form adresi (`form_endpoint`) boş. Formlar hiçbir şey göndermez. Dosya: `src/site.config.mjs`

Sosyal medya bağlantısı yok. Bu bir hata değildir. Site bağlantıları gizler.

## Bütünüyle örnek kayıtlar

- **Arbeit, die sich sehen lassen kann** kaydının tamamı örnektir. Dosya: `src/content/pages/careers.yaml`
- **Cookie-Richtlinie** kaydının tamamı örnektir. Dosya: `src/content/pages/cookies.yaml`
- **Auftragsverarbeitungsvertrag** kaydının tamamı örnektir. Dosya: `src/content/pages/data_processing.yaml`
- **Unternehmensführung** kaydının tamamı örnektir. Dosya: `src/content/pages/governance.yaml`
- **Impressum** kaydının tamamı örnektir. Dosya: `src/content/pages/impressum.yaml`
- **Investor Relations: {{INVESTOR_NAME}} und der Stand von {{PRODUCT_NAME}}** kaydının tamamı örnektir. Dosya: `src/content/pages/investors.yaml`
- **Unterauftragsverarbeiter** kaydının tamamı örnektir. Dosya: `src/content/pages/subprocessors.yaml`
- **Lieferanten: Verlässlichkeit auf beiden Seiten** kaydının tamamı örnektir. Dosya: `src/content/pages/suppliers.yaml`
- **Danke für Ihr Interesse** kaydının tamamı örnektir. Dosya: `src/content/pages/thank_you.yaml`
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

- **home-hero** fotoğrafı örnektir. Dosya: `src/assets/images/heroes/home-hero.jpg`
- **products-hero** fotoğrafı örnektir. Dosya: `src/assets/images/heroes/products-hero.jpg`
- **services-hero** fotoğrafı örnektir. Dosya: `src/assets/images/heroes/services-hero.jpg`
- **solutions-hero** fotoğrafı örnektir. Dosya: `src/assets/images/heroes/solutions-hero.jpg`
- **customers-hero** fotoğrafı örnektir. Dosya: `src/assets/images/heroes/customers-hero.jpg`
- **resources-hero** fotoğrafı örnektir. Dosya: `src/assets/images/heroes/resources-hero.jpg`
- **company-hero** fotoğrafı örnektir. Dosya: `src/assets/images/heroes/company-hero.jpg`
- **trust-hero** fotoğrafı örnektir. Dosya: `src/assets/images/heroes/trust-hero.jpg`
- **support-hero** fotoğrafı örnektir. Dosya: `src/assets/images/heroes/support-hero.jpg`
- **contact-hero** fotoğrafı örnektir. Dosya: `src/assets/images/heroes/contact-hero.jpg`
- **news-hero** fotoğrafı örnektir. Dosya: `src/assets/images/heroes/news-hero.jpg`
- **careers-hero** fotoğrafı örnektir. Dosya: `src/assets/images/heroes/careers-hero.jpg`
- **partners-hero** fotoğrafı örnektir. Dosya: `src/assets/images/heroes/partners-hero.jpg`
- **suppliers-hero** fotoğrafı örnektir. Dosya: `src/assets/images/heroes/suppliers-hero.jpg`
- **responsibility-hero** fotoğrafı örnektir. Dosya: `src/assets/images/heroes/responsibility-hero.jpg`
- **governance-hero** fotoğrafı örnektir. Dosya: `src/assets/images/heroes/governance-hero.jpg`
- **investors-hero** fotoğrafı örnektir. Dosya: `src/assets/images/heroes/investors-hero.jpg`
- **speak-up-hero** fotoğrafı örnektir. Dosya: `src/assets/images/heroes/speak-up-hero.jpg`
- **product-platform** fotoğrafı örnektir. Dosya: `src/assets/images/products/product-platform.jpg`
- **product-hrms** fotoğrafı örnektir. Dosya: `src/assets/images/products/product-hrms.jpg`
- **product-crm** fotoğrafı örnektir. Dosya: `src/assets/images/products/product-crm.jpg`
- **product-webshop** fotoğrafı örnektir. Dosya: `src/assets/images/products/product-webshop.jpg`
- **service-rollout** fotoğrafı örnektir. Dosya: `src/assets/images/services/service-rollout.jpg`
- **service-training** fotoğrafı örnektir. Dosya: `src/assets/images/services/service-training.jpg`
- **service-integration** fotoğrafı örnektir. Dosya: `src/assets/images/services/service-integration.jpg`
- **service-care** fotoğrafı örnektir. Dosya: `src/assets/images/services/service-care.jpg`
- **solution-ai** fotoğrafı örnektir. Dosya: `src/assets/images/solutions/solution-ai.jpg`
- **solution-leave** fotoğrafı örnektir. Dosya: `src/assets/images/solutions/solution-leave.jpg`
- **solution-manufacturing** fotoğrafı örnektir. Dosya: `src/assets/images/solutions/solution-manufacturing.jpg`
- **solution-retail** fotoğrafı örnektir. Dosya: `src/assets/images/solutions/solution-retail.jpg`
- **story-nordlicht** fotoğrafı örnektir. Dosya: `src/assets/images/stories/story-nordlicht.jpg`
- **story-atlas** fotoğrafı örnektir. Dosya: `src/assets/images/stories/story-atlas.jpg`
- **story-brightwell** fotoğrafı örnektir. Dosya: `src/assets/images/stories/story-brightwell.jpg`
- **guide-ai-approval** fotoğrafı örnektir. Dosya: `src/assets/images/resources/guide-ai-approval.jpg`
- **guide-data** fotoğrafı örnektir. Dosya: `src/assets/images/resources/guide-data.jpg`
- **guide-headless** fotoğrafı örnektir. Dosya: `src/assets/images/resources/guide-headless.jpg`
- **report-mittelstand** fotoğrafı örnektir. Dosya: `src/assets/images/resources/report-mittelstand.jpg`
- **article-personnel-file** fotoğrafı örnektir. Dosya: `src/assets/images/resources/article-personnel-file.jpg`
- **event-webinar** fotoğrafı örnektir. Dosya: `src/assets/images/resources/event-webinar.jpg`
- **news-istanbul** fotoğrafı örnektir. Dosya: `src/assets/images/resources/news-istanbul.jpg`
- **news-partners** fotoğrafı örnektir. Dosya: `src/assets/images/resources/news-partners.jpg`
- **news-preview** fotoğrafı örnektir. Dosya: `src/assets/images/resources/news-preview.jpg`
- **news-security** fotoğrafı örnektir. Dosya: `src/assets/images/resources/news-security.jpg`
- **job-backend** fotoğrafı örnektir. Dosya: `src/assets/images/jobs/job-backend.jpg`
- **job-customer-success** fotoğrafı örnektir. Dosya: `src/assets/images/jobs/job-customer-success.jpg`
- **job-design** fotoğrafı örnektir. Dosya: `src/assets/images/jobs/job-design.jpg`
- **job-frontend** fotoğrafı örnektir. Dosya: `src/assets/images/jobs/job-frontend.jpg`
- **office-berlin** fotoğrafı örnektir. Dosya: `src/assets/images/offices/office-berlin.jpg`
- **office-istanbul** fotoğrafı örnektir. Dosya: `src/assets/images/offices/office-istanbul.jpg`
- **office-london** fotoğrafı örnektir. Dosya: `src/assets/images/offices/office-london.jpg`
- **portrait-brandt** fotoğrafı örnektir. Kişi fotoğrafıdır, değiştirin. Dosya: `src/assets/images/people/portrait-brandt.jpg`
- **portrait-kaya** fotoğrafı örnektir. Kişi fotoğrafıdır, değiştirin. Dosya: `src/assets/images/people/portrait-kaya.jpg`
- **portrait-wren** fotoğrafı örnektir. Kişi fotoğrafıdır, değiştirin. Dosya: `src/assets/images/people/portrait-wren.jpg`
- **portrait-aksoy** fotoğrafı örnektir. Kişi fotoğrafıdır, değiştirin. Dosya: `src/assets/images/people/portrait-aksoy.jpg`
- **portrait-feld** fotoğrafı örnektir. Kişi fotoğrafıdır, değiştirin. Dosya: `src/assets/images/people/portrait-feld.jpg`
- **portrait-demir** fotoğrafı örnektir. Kişi fotoğrafıdır, değiştirin. Dosya: `src/assets/images/people/portrait-demir.jpg`

## Örnek bölümler: de-DE

- **Arbeit, die sich sehen lassen kann** sayfasındaki **So läuft die Bewerbung** bölümü örnektir. Dosya: `src/content/pages/careers.yaml`, bölüm: `ablauf`
- **Arbeit, die sich sehen lassen kann** sayfasındaki **Fragen rund um Ihre Bewerbung** bölümü örnektir. Dosya: `src/content/pages/careers.yaml`, bölüm: `fragen`
- **Ein offenes Fundament für Unternehmenssoftware** sayfasındaki **Führungsteam** bölümü örnektir. Dosya: `src/content/pages/company.yaml`, bölüm: `team`
- **Ein offenes Fundament für Unternehmenssoftware** sayfasındaki **Standorte** bölümü örnektir. Dosya: `src/content/pages/company.yaml`, bölüm: `standorte`
- **Sprechen wir miteinander** sayfasındaki **Ihre Anfrage** bölümü örnektir. Dosya: `src/content/pages/contact.yaml`, bölüm: `formular`
- **Sprechen wir miteinander** sayfasındaki **Weitere Wege zu uns** bölümü örnektir. Dosya: `src/content/pages/contact.yaml`, bölüm: `wege`
- **Cookie-Richtlinie** sayfasındaki **Verantwortlicher** bölümü örnektir. Dosya: `src/content/pages/cookies.yaml`, bölüm: `controller`
- **Cookie-Richtlinie** sayfasındaki **Ihre Rechte** bölümü örnektir. Dosya: `src/content/pages/cookies.yaml`, bölüm: `rights`
- **Unternehmensführung** sayfasındaki **Geschäftsführung und Beirat** bölümü örnektir. Dosya: `src/content/pages/governance.yaml`, bölüm: `gremien`
- **Unternehmensführung** sayfasındaki **Der Sitz von {{INVESTOR_NAME}} im Beirat** bölümü örnektir. Dosya: `src/content/pages/governance.yaml`, bölüm: `investor`
- **Investor Relations: {{INVESTOR_NAME}} und der Stand von {{PRODUCT_NAME}}** sayfasındaki **Die Runde auf einen Blick** bölümü örnektir. Dosya: `src/content/pages/investors.yaml`, bölüm: `kennzahlen`
- **Investor Relations: {{INVESTOR_NAME}} und der Stand von {{PRODUCT_NAME}}** sayfasındaki **Wohin das Kapital fließt** bölümü örnektir. Dosya: `src/content/pages/investors.yaml`, bölüm: `mittelverwendung`
- **Investor Relations: {{INVESTOR_NAME}} und der Stand von {{PRODUCT_NAME}}** sayfasındaki **Mitsprache mit klaren Regeln** bölümü örnektir. Dosya: `src/content/pages/investors.yaml`, bölüm: `governance`
- **Investor Relations: {{INVESTOR_NAME}} und der Stand von {{PRODUCT_NAME}}** sayfasındaki **Gesellschafter von {{PRODUCT_NAME}}** bölümü örnektir. Dosya: `src/content/pages/investors.yaml`, bölüm: `struktur`
- **Hinweisgebersystem** sayfasındaki **Hinweis abgeben** bölümü örnektir. Dosya: `src/content/pages/speak_up.yaml`, bölüm: `meldung`
- **Lieferanten: Verlässlichkeit auf beiden Seiten** sayfasındaki **Ablauf der Aufnahme** bölümü örnektir. Dosya: `src/content/pages/suppliers.yaml`, bölüm: `aufnahme`
- **Support: Wege von heute und Support-Zugang im Produkt** sayfasındaki **Support-Anfrage senden** bölümü örnektir. Dosya: `src/content/pages/support.yaml`, bölüm: `anfrage`
- **Senior Python-Backend-Entwickler (m/w/d)** sayfasındaki **Jetzt bewerben** bölümü örnektir. Dosya: `src/content/jobs/backend.yaml`, bölüm: `bewerbung`
- **Mid-Level Customer Success Manager (Türkei) (m/w/d)** sayfasındaki **Jetzt bewerben** bölümü örnektir. Dosya: `src/content/jobs/customer-success.yaml`, bölüm: `bewerbung`
- **Mid-Level Product Designer (m/w/d)** sayfasındaki **Jetzt bewerben** bölümü örnektir. Dosya: `src/content/jobs/design.yaml`, bölüm: `bewerbung`
- **Junior Frontend-Entwickler (m/w/d)** sayfasındaki **Jetzt bewerben** bölümü örnektir. Dosya: `src/content/jobs/frontend.yaml`, bölüm: `bewerbung`
- **Mid-Level Full-Stack-Entwickler (Python, TypeScript) (m/w/d)** sayfasındaki **Jetzt bewerben** bölümü örnektir. Dosya: `src/content/jobs/fullstack.yaml`, bölüm: `bewerbung`
- **Senior DevOps Engineer (m/w/d)** sayfasındaki **Jetzt bewerben** bölümü örnektir. Dosya: `src/content/jobs/platform-operations.yaml`, bölüm: `bewerbung`
- **Mid-Level Technical Writer (m/w/d)** sayfasındaki **Jetzt bewerben** bölümü örnektir. Dosya: `src/content/jobs/technical-writing.yaml`, bölüm: `bewerbung`

## Örnek bölümler: en-GB

- **Careers: work you can show the world** sayfasındaki **How the application process works** bölümü örnektir. Dosya: `src/content/pages/careers.yaml`, bölüm: `ablauf`
- **Careers: work you can show the world** sayfasındaki **Questions about your application** bölümü örnektir. Dosya: `src/content/pages/careers.yaml`, bölüm: `fragen`
- **An open foundation for business software** sayfasındaki **Leadership team** bölümü örnektir. Dosya: `src/content/pages/company.yaml`, bölüm: `team`
- **An open foundation for business software** sayfasındaki **Offices** bölümü örnektir. Dosya: `src/content/pages/company.yaml`, bölüm: `standorte`
- **Let's talk** sayfasındaki **Your enquiry** bölümü örnektir. Dosya: `src/content/pages/contact.yaml`, bölüm: `formular`
- **Let's talk** sayfasındaki **Other ways to reach us** bölümü örnektir. Dosya: `src/content/pages/contact.yaml`, bölüm: `wege`
- **Cookie policy** sayfasındaki **Controller** bölümü örnektir. Dosya: `src/content/pages/cookies.yaml`, bölüm: `controller`
- **Cookie policy** sayfasındaki **Your rights** bölümü örnektir. Dosya: `src/content/pages/cookies.yaml`, bölüm: `rights`
- **Corporate governance** sayfasındaki **Management and advisory board** bölümü örnektir. Dosya: `src/content/pages/governance.yaml`, bölüm: `gremien`
- **Corporate governance** sayfasındaki **The {{INVESTOR_NAME}} seat on the advisory board** bölümü örnektir. Dosya: `src/content/pages/governance.yaml`, bölüm: `investor`
- **Investor relations: {{INVESTOR_NAME}} and the state of {{PRODUCT_NAME}}** sayfasındaki **The round at a glance** bölümü örnektir. Dosya: `src/content/pages/investors.yaml`, bölüm: `kennzahlen`
- **Investor relations: {{INVESTOR_NAME}} and the state of {{PRODUCT_NAME}}** sayfasındaki **Where the capital goes** bölümü örnektir. Dosya: `src/content/pages/investors.yaml`, bölüm: `mittelverwendung`
- **Investor relations: {{INVESTOR_NAME}} and the state of {{PRODUCT_NAME}}** sayfasındaki **A voice, with clear rules** bölümü örnektir. Dosya: `src/content/pages/investors.yaml`, bölüm: `governance`
- **Investor relations: {{INVESTOR_NAME}} and the state of {{PRODUCT_NAME}}** sayfasındaki **Shareholders in {{PRODUCT_NAME}}** bölümü örnektir. Dosya: `src/content/pages/investors.yaml`, bölüm: `struktur`
- **Speak up** sayfasındaki **Make a report** bölümü örnektir. Dosya: `src/content/pages/speak_up.yaml`, bölüm: `meldung`
- **Suppliers: reliability on both sides** sayfasındaki **How onboarding works** bölümü örnektir. Dosya: `src/content/pages/suppliers.yaml`, bölüm: `aufnahme`
- **Support: channels today and support access in the product** sayfasındaki **Send a support request** bölümü örnektir. Dosya: `src/content/pages/support.yaml`, bölüm: `anfrage`
- **Senior Python Backend Developer** sayfasındaki **Apply now** bölümü örnektir. Dosya: `src/content/jobs/backend.yaml`, bölüm: `bewerbung`
- **Mid-level Customer Success Manager (Türkiye)** sayfasındaki **Apply now** bölümü örnektir. Dosya: `src/content/jobs/customer-success.yaml`, bölüm: `bewerbung`
- **Mid-level Product Designer** sayfasındaki **Apply now** bölümü örnektir. Dosya: `src/content/jobs/design.yaml`, bölüm: `bewerbung`
- **Junior Frontend Developer** sayfasındaki **Apply now** bölümü örnektir. Dosya: `src/content/jobs/frontend.yaml`, bölüm: `bewerbung`
- **Mid-level Full-stack Developer (Python, TypeScript)** sayfasındaki **Apply now** bölümü örnektir. Dosya: `src/content/jobs/fullstack.yaml`, bölüm: `bewerbung`
- **Senior DevOps Engineer** sayfasındaki **Apply now** bölümü örnektir. Dosya: `src/content/jobs/platform-operations.yaml`, bölüm: `bewerbung`
- **Mid-level Technical Writer** sayfasındaki **Apply now** bölümü örnektir. Dosya: `src/content/jobs/technical-writing.yaml`, bölüm: `bewerbung`

## Örnek bölümler: tr-TR

- **Kariyer: imzanızı taşıyan işler** sayfasındaki **Başvuru nasıl ilerler?** bölümü örnektir. Dosya: `src/content/pages/careers.yaml`, bölüm: `ablauf`
- **Kariyer: imzanızı taşıyan işler** sayfasındaki **Başvurunuzla ilgili sorular** bölümü örnektir. Dosya: `src/content/pages/careers.yaml`, bölüm: `fragen`
- **İşletme yazılımları için açık bir temel** sayfasındaki **Yönetim ekibi** bölümü örnektir. Dosya: `src/content/pages/company.yaml`, bölüm: `team`
- **İşletme yazılımları için açık bir temel** sayfasındaki **Ofisler** bölümü örnektir. Dosya: `src/content/pages/company.yaml`, bölüm: `standorte`
- **Gelin, konuşalım** sayfasındaki **Talebiniz** bölümü örnektir. Dosya: `src/content/pages/contact.yaml`, bölüm: `formular`
- **Gelin, konuşalım** sayfasındaki **Bize ulaşmanın diğer yolları** bölümü örnektir. Dosya: `src/content/pages/contact.yaml`, bölüm: `wege`
- **Çerez politikası** sayfasındaki **Veri sorumlusu** bölümü örnektir. Dosya: `src/content/pages/cookies.yaml`, bölüm: `controller`
- **Çerez politikası** sayfasındaki **Haklarınız** bölümü örnektir. Dosya: `src/content/pages/cookies.yaml`, bölüm: `rights`
- **Kurumsal yönetim** sayfasındaki **Yönetim ve danışma kurulu** bölümü örnektir. Dosya: `src/content/pages/governance.yaml`, bölüm: `gremien`
- **Kurumsal yönetim** sayfasındaki **{{INVESTOR_NAME}} holdinginin danışma kurulundaki koltuğu** bölümü örnektir. Dosya: `src/content/pages/governance.yaml`, bölüm: `investor`
- **{{INVESTOR_NAME}} ve {{PRODUCT_NAME}} ürününün bugünkü durumu** sayfasındaki **Tek bakışta yatırım turu** bölümü örnektir. Dosya: `src/content/pages/investors.yaml`, bölüm: `kennzahlen`
- **{{INVESTOR_NAME}} ve {{PRODUCT_NAME}} ürününün bugünkü durumu** sayfasındaki **Sermaye nereye gidiyor?** bölümü örnektir. Dosya: `src/content/pages/investors.yaml`, bölüm: `mittelverwendung`
- **{{INVESTOR_NAME}} ve {{PRODUCT_NAME}} ürününün bugünkü durumu** sayfasındaki **Açık kurallarla söz hakkı** bölümü örnektir. Dosya: `src/content/pages/investors.yaml`, bölüm: `governance`
- **{{INVESTOR_NAME}} ve {{PRODUCT_NAME}} ürününün bugünkü durumu** sayfasındaki **{{PRODUCT_NAME}} ortaklık yapısı** bölümü örnektir. Dosya: `src/content/pages/investors.yaml`, bölüm: `struktur`
- **Etik bildirim** sayfasındaki **Bildirimde bulunun** bölümü örnektir. Dosya: `src/content/pages/speak_up.yaml`, bölüm: `meldung`
- **Tedarikçiler: iki yönlü güven** sayfasındaki **Kabul süreci** bölümü örnektir. Dosya: `src/content/pages/suppliers.yaml`, bölüm: `aufnahme`
- **Destek yolları ve üründe destek erişimi** sayfasındaki **Destek talebi gönderin** bölümü örnektir. Dosya: `src/content/pages/support.yaml`, bölüm: `anfrage`
- **Kıdemli Python Backend Geliştirici** sayfasındaki **Hemen başvurun** bölümü örnektir. Dosya: `src/content/jobs/backend.yaml`, bölüm: `bewerbung`
- **Mid-Level Customer Success Yöneticisi (Türkiye)** sayfasındaki **Hemen başvurun** bölümü örnektir. Dosya: `src/content/jobs/customer-success.yaml`, bölüm: `bewerbung`
- **Mid-Level Ürün Tasarımcısı** sayfasındaki **Hemen başvurun** bölümü örnektir. Dosya: `src/content/jobs/design.yaml`, bölüm: `bewerbung`
- **Junior Frontend Geliştirici** sayfasındaki **Hemen başvurun** bölümü örnektir. Dosya: `src/content/jobs/frontend.yaml`, bölüm: `bewerbung`
- **Mid-Level Full-stack Geliştirici (Python, TypeScript)** sayfasındaki **Hemen başvurun** bölümü örnektir. Dosya: `src/content/jobs/fullstack.yaml`, bölüm: `bewerbung`
- **Kıdemli DevOps Mühendisi** sayfasındaki **Hemen başvurun** bölümü örnektir. Dosya: `src/content/jobs/platform-operations.yaml`, bölüm: `bewerbung`
- **Mid-Level Teknik Yazar** sayfasındaki **Hemen başvurun** bölümü örnektir. Dosya: `src/content/jobs/technical-writing.yaml`, bölüm: `bewerbung`

Toplam: 147 madde.
