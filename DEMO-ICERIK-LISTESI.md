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

- **Karriere: Arbeit, die sich sehen lassen kann** kaydının tamamı örnektir. Dosya: `src/content/pages/careers.yaml`
- **Kundengeschichten** kaydının tamamı örnektir. Dosya: `src/content/pages/customers.yaml`
- **Auftragsverarbeitungsvertrag** kaydının tamamı örnektir. Dosya: `src/content/pages/data_processing.yaml`
- **Unternehmensführung** kaydının tamamı örnektir. Dosya: `src/content/pages/governance.yaml`
- **Impressum** kaydının tamamı örnektir. Dosya: `src/content/pages/impressum.yaml`
- **Investor Relations** kaydının tamamı örnektir. Dosya: `src/content/pages/investors.yaml`
- **Neuigkeiten** kaydının tamamı örnektir. Dosya: `src/content/pages/news.yaml`
- **Partner werden: Ihre Kunden, unser Fundament** kaydının tamamı örnektir. Dosya: `src/content/pages/partners.yaml`
- **Unsere Verantwortung** kaydının tamamı örnektir. Dosya: `src/content/pages/responsibility.yaml`
- **Dienstleistungen** kaydının tamamı örnektir. Dosya: `src/content/pages/services.yaml`
- **Hinweisgebersystem** kaydının tamamı örnektir. Dosya: `src/content/pages/speak_up.yaml`
- **Unterauftragsverarbeiter** kaydının tamamı örnektir. Dosya: `src/content/pages/subprocessors.yaml`
- **Lieferanten: Verlässlichkeit auf beiden Seiten** kaydının tamamı örnektir. Dosya: `src/content/pages/suppliers.yaml`
- **Vielen Dank für Ihre Nachricht** kaydının tamamı örnektir. Dosya: `src/content/pages/thank_you.yaml`
- **Betreuung und Wartung** kaydının tamamı örnektir. Dosya: `src/content/services/betreuung.yaml`
- **Einführung und Migration** kaydının tamamı örnektir. Dosya: `src/content/services/einfuehrung.yaml`
- **Integrationen** kaydının tamamı örnektir. Dosya: `src/content/services/integration.yaml`
- **Schulung** kaydının tamamı örnektir. Dosya: `src/content/services/schulung.yaml`
- **Produktion** kaydının tamamı örnektir. Dosya: `src/content/solutions/fertigung.yaml`
- **Handel** kaydının tamamı örnektir. Dosya: `src/content/solutions/handel.yaml`
- **Atlas Ölçüm: Schichtplanung ohne Engpässe** kaydının tamamı örnektir. Dosya: `src/content/stories/atlas.yaml`
- **Brightwell Analytics: KI mit klaren Regeln** kaydının tamamı örnektir. Dosya: `src/content/stories/brightwell.yaml`
- **Nordlicht Logistik: Urlaub in Minuten statt Tagen** kaydının tamamı örnektir. Dosya: `src/content/stories/nordlicht.yaml`
- **Mittelstand 2026: viele Programme, klare Regeln für KI** kaydının tamamı örnektir. Dosya: `src/content/resources/mittelstand-report.yaml`
- **Neues Büro in İstanbul eröffnet** kaydının tamamı örnektir. Dosya: `src/content/resources/news-istanbul-office.yaml`
- **Partnerprogramm für Beratungshäuser gestartet** kaydının tamamı örnektir. Dosya: `src/content/resources/news-partner-programme.yaml`
- **Erste Vorschau: Zwölf Pilotunternehmen testen das Panel** kaydının tamamı örnektir. Dosya: `src/content/resources/news-platform-preview.yaml`
- **Unabhängige Sicherheitsprüfung abgeschlossen** kaydının tamamı örnektir. Dosya: `src/content/resources/news-security-audit.yaml`
- **Vom Aktenschrank zur digitalen Personalakte in fünf Schritten** kaydının tamamı örnektir. Dosya: `src/content/resources/personalakte.yaml`
- **Webinar: Urlaubsanträge in zehn Minuten einrichten** kaydının tamamı örnektir. Dosya: `src/content/resources/webinar-urlaub.yaml`
- **Backend-Entwicklung mit Frappe (m/w/d)** kaydının tamamı örnektir. Dosya: `src/content/jobs/backend.yaml`
- **Kundenerfolg Türkei (m/w/d)** kaydının tamamı örnektir. Dosya: `src/content/jobs/customer-success.yaml`
- **Produktdesign (m/w/d)** kaydının tamamı örnektir. Dosya: `src/content/jobs/design.yaml`
- **Frontend-Entwicklung mit React (m/w/d)** kaydının tamamı örnektir. Dosya: `src/content/jobs/frontend.yaml`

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
- **portrait-hartmann** fotoğrafı örnektir. Kişi fotoğrafıdır, değiştirin. Dosya: `src/assets/images/people/portrait-hartmann.jpg`
- **portrait-ashdown** fotoğrafı örnektir. Kişi fotoğrafıdır, değiştirin. Dosya: `src/assets/images/people/portrait-ashdown.jpg`
- **portrait-yildiz** fotoğrafı örnektir. Kişi fotoğrafıdır, değiştirin. Dosya: `src/assets/images/people/portrait-yildiz.jpg`

## Örnek bölümler: de-DE

- **Ein offenes Fundament für Unternehmenssoftware** sayfasındaki **Führungsteam** bölümü örnektir. Dosya: `src/content/pages/company.yaml`, bölüm: `team`
- **Ein offenes Fundament für Unternehmenssoftware** sayfasındaki **Standorte** bölümü örnektir. Dosya: `src/content/pages/company.yaml`, bölüm: `standorte`
- **Sprechen wir miteinander** sayfasındaki **Ihre Anfrage** bölümü örnektir. Dosya: `src/content/pages/contact.yaml`, bölüm: `formular`
- **Sprechen wir miteinander** sayfasındaki **Weitere Wege zu uns** bölümü örnektir. Dosya: `src/content/pages/contact.yaml`, bölüm: `wege`
- **Sprechen wir miteinander** sayfasındaki **Was mit Ihrer Anfrage geschieht** bölümü örnektir. Dosya: `src/content/pages/contact.yaml`, bölüm: `anliegen`
- **Ein Panel für Ihr ganzes Unternehmen. Das letzte Wort haben Sie.** sayfasındaki **Diese Unternehmen planen bereits mit uns** bölümü örnektir. Dosya: `src/content/pages/home.yaml`, bölüm: `kunden`
- **Ein Panel für Ihr ganzes Unternehmen. Das letzte Wort haben Sie.** sayfasındaki **In Zahlen** bölümü örnektir. Dosya: `src/content/pages/home.yaml`, bölüm: `zahlen`
- **Ein Panel für Ihr ganzes Unternehmen. Das letzte Wort haben Sie.** sayfasındaki **Stimmen aus dem Pilotbetrieb** bölümü örnektir. Dosya: `src/content/pages/home.yaml`, bölüm: `stimmen`
- **Ein Panel für Ihr ganzes Unternehmen. Das letzte Wort haben Sie.** sayfasındaki **Pläne und Preise** bölümü örnektir. Dosya: `src/content/pages/home.yaml`, bölüm: `plaene`
- **Support: Antworten für heute, Wege für morgen** sayfasındaki **Support-Anfrage senden** bölümü örnektir. Dosya: `src/content/pages/support.yaml`, bölüm: `anfrage`
- **Trust Center** sayfasındaki **Zertifikate und Nachweise** bölümü örnektir. Dosya: `src/content/pages/trust.yaml`, bölüm: `zertifikate`
- **CRM** sayfasındaki **Geplante Funktionen** bölümü örnektir. Dosya: `src/content/products/crm.yaml`, bölüm: `funktionen`
- **{{PRODUCT_NAME}} Plattform** sayfasındaki **Pläne und Preise** bölümü örnektir. Dosya: `src/content/products/platform.yaml`, bölüm: `preise`
- **Webshop** sayfasındaki **Geplante Funktionen** bölümü örnektir. Dosya: `src/content/products/webshop.yaml`, bölüm: `funktionen`
- **Backend-Entwicklung mit Frappe (m/w/d)** sayfasındaki **Jetzt bewerben** bölümü örnektir. Dosya: `src/content/jobs/backend.yaml`, bölüm: `bewerbung`
- **Kundenerfolg Türkei (m/w/d)** sayfasındaki **Jetzt bewerben** bölümü örnektir. Dosya: `src/content/jobs/customer-success.yaml`, bölüm: `bewerbung`
- **Produktdesign (m/w/d)** sayfasındaki **Jetzt bewerben** bölümü örnektir. Dosya: `src/content/jobs/design.yaml`, bölüm: `bewerbung`
- **Frontend-Entwicklung mit React (m/w/d)** sayfasındaki **Jetzt bewerben** bölümü örnektir. Dosya: `src/content/jobs/frontend.yaml`, bölüm: `bewerbung`

## Örnek bölümler: en-GB

- **An open foundation for business software** sayfasındaki **Leadership team** bölümü örnektir. Dosya: `src/content/pages/company.yaml`, bölüm: `team`
- **An open foundation for business software** sayfasındaki **Offices** bölümü örnektir. Dosya: `src/content/pages/company.yaml`, bölüm: `standorte`
- **Let's talk** sayfasındaki **Your enquiry** bölümü örnektir. Dosya: `src/content/pages/contact.yaml`, bölüm: `formular`
- **Let's talk** sayfasındaki **Other ways to reach us** bölümü örnektir. Dosya: `src/content/pages/contact.yaml`, bölüm: `wege`
- **Let's talk** sayfasındaki **What happens to your enquiry** bölümü örnektir. Dosya: `src/content/pages/contact.yaml`, bölüm: `anliegen`
- **One panel for your whole company. The final say is always yours.** sayfasındaki **Companies already planning with us** bölümü örnektir. Dosya: `src/content/pages/home.yaml`, bölüm: `kunden`
- **One panel for your whole company. The final say is always yours.** sayfasındaki **In numbers** bölümü örnektir. Dosya: `src/content/pages/home.yaml`, bölüm: `zahlen`
- **One panel for your whole company. The final say is always yours.** sayfasındaki **Voices from the pilot** bölümü örnektir. Dosya: `src/content/pages/home.yaml`, bölüm: `stimmen`
- **One panel for your whole company. The final say is always yours.** sayfasındaki **Plans and prices** bölümü örnektir. Dosya: `src/content/pages/home.yaml`, bölüm: `plaene`
- **Support: answers for today, channels for tomorrow** sayfasındaki **Send a support request** bölümü örnektir. Dosya: `src/content/pages/support.yaml`, bölüm: `anfrage`
- **Trust centre** sayfasındaki **Certificates and evidence** bölümü örnektir. Dosya: `src/content/pages/trust.yaml`, bölüm: `zertifikate`
- **CRM** sayfasındaki **Planned capabilities** bölümü örnektir. Dosya: `src/content/products/crm.yaml`, bölüm: `funktionen`
- **{{PRODUCT_NAME}} platform** sayfasındaki **Plans and prices** bölümü örnektir. Dosya: `src/content/products/platform.yaml`, bölüm: `preise`
- **Webshop** sayfasındaki **Planned capabilities** bölümü örnektir. Dosya: `src/content/products/webshop.yaml`, bölüm: `funktionen`
- **Backend developer, Frappe** sayfasındaki **Apply now** bölümü örnektir. Dosya: `src/content/jobs/backend.yaml`, bölüm: `bewerbung`
- **Customer success, Türkiye** sayfasındaki **Apply now** bölümü örnektir. Dosya: `src/content/jobs/customer-success.yaml`, bölüm: `bewerbung`
- **Product designer** sayfasındaki **Apply now** bölümü örnektir. Dosya: `src/content/jobs/design.yaml`, bölüm: `bewerbung`
- **Frontend developer, React** sayfasındaki **Apply now** bölümü örnektir. Dosya: `src/content/jobs/frontend.yaml`, bölüm: `bewerbung`

## Örnek bölümler: tr-TR

- **İşletme yazılımları için açık bir temel** sayfasındaki **Yönetim ekibi** bölümü örnektir. Dosya: `src/content/pages/company.yaml`, bölüm: `team`
- **İşletme yazılımları için açık bir temel** sayfasındaki **Ofisler** bölümü örnektir. Dosya: `src/content/pages/company.yaml`, bölüm: `standorte`
- **Gelin, konuşalım** sayfasındaki **Talebiniz** bölümü örnektir. Dosya: `src/content/pages/contact.yaml`, bölüm: `formular`
- **Gelin, konuşalım** sayfasındaki **Bize ulaşmanın diğer yolları** bölümü örnektir. Dosya: `src/content/pages/contact.yaml`, bölüm: `wege`
- **Gelin, konuşalım** sayfasındaki **Talebiniz bize ulaşınca ne olur?** bölümü örnektir. Dosya: `src/content/pages/contact.yaml`, bölüm: `anliegen`
- **Bütün şirketiniz tek panelde. Son söz her zaman sizde.** sayfasındaki **Şimdiden bizimle plan yapan şirketler** bölümü örnektir. Dosya: `src/content/pages/home.yaml`, bölüm: `kunden`
- **Bütün şirketiniz tek panelde. Son söz her zaman sizde.** sayfasındaki **Rakamlarla** bölümü örnektir. Dosya: `src/content/pages/home.yaml`, bölüm: `zahlen`
- **Bütün şirketiniz tek panelde. Son söz her zaman sizde.** sayfasındaki **Pilot dönemden sesler** bölümü örnektir. Dosya: `src/content/pages/home.yaml`, bölüm: `stimmen`
- **Bütün şirketiniz tek panelde. Son söz her zaman sizde.** sayfasındaki **Planlar ve fiyatlar** bölümü örnektir. Dosya: `src/content/pages/home.yaml`, bölüm: `plaene`
- **Destek: Bugünün yanıtları, yarının yolları** sayfasındaki **Destek talebi gönderin** bölümü örnektir. Dosya: `src/content/pages/support.yaml`, bölüm: `anfrage`
- **Güven merkezi** sayfasındaki **Sertifikalar ve belgeler** bölümü örnektir. Dosya: `src/content/pages/trust.yaml`, bölüm: `zertifikate`
- **CRM** sayfasındaki **Planlanan özellikler** bölümü örnektir. Dosya: `src/content/products/crm.yaml`, bölüm: `funktionen`
- **{{PRODUCT_NAME}} platformu** sayfasındaki **Planlar ve fiyatlar** bölümü örnektir. Dosya: `src/content/products/platform.yaml`, bölüm: `preise`
- **Webshop** sayfasındaki **Planlanan özellikler** bölümü örnektir. Dosya: `src/content/products/webshop.yaml`, bölüm: `funktionen`
- **Arka uç geliştirici (Frappe)** sayfasındaki **Hemen başvurun** bölümü örnektir. Dosya: `src/content/jobs/backend.yaml`, bölüm: `bewerbung`
- **Müşteri başarısı uzmanı (Türkiye)** sayfasındaki **Hemen başvurun** bölümü örnektir. Dosya: `src/content/jobs/customer-success.yaml`, bölüm: `bewerbung`
- **Ürün tasarımcısı** sayfasındaki **Hemen başvurun** bölümü örnektir. Dosya: `src/content/jobs/design.yaml`, bölüm: `bewerbung`
- **Ön yüz geliştirici (React)** sayfasındaki **Hemen başvurun** bölümü örnektir. Dosya: `src/content/jobs/frontend.yaml`, bölüm: `bewerbung`

Toplam: 150 madde.
