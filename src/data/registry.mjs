// Page registry, header and footer structure from the owner's information architecture
// (BILGI-MIMARISI.yaml and DIL-VE-GILT.md). Labels live in the message files (src/i18n);
// this file holds only ids, paths, hierarchy and order. Nothing here is listed by hand elsewhere.

/** Locales in the owner's order. The first one is the default and source locale. */
export const LOCALES = [
  { code: 'de-DE', prefix: 'de', name: 'Deutsch' },
  { code: 'en-GB', prefix: 'en-gb', name: 'English (UK)' },
  { code: 'tr-TR', prefix: 'tr', name: 'Türkçe' },
  // Russian version (owner's request, 26 December 2026): prepared for the planned Russia region, which is not
  // live yet. Paths are Latin transliterations and match corecore.dev where the page is the same.
  { code: 'ru-RU', prefix: 'ru', name: 'Русский' },
];
export const DEFAULT_LOCALE = 'de-DE';
export const LOCALE_CODES = LOCALES.map((l) => l.code);

/** Registry pages: path per locale (empty path = locale home) and the parent page id. */
export const PAGES = {
  home: { parent: null, paths: { 'de-DE': '', 'en-GB': '', 'tr-TR': '', 'ru-RU': '' } },
  products: { parent: 'home', paths: { 'de-DE': '/produkte', 'en-GB': '/products', 'tr-TR': '/urunler', 'ru-RU': '/produkty' } },
  platform: { parent: 'home', paths: { 'de-DE': '/plattform', 'en-GB': '/platform', 'tr-TR': '/platform', 'ru-RU': '/platforma' } },
  services: { parent: 'home', paths: { 'de-DE': '/dienstleistungen', 'en-GB': '/services', 'tr-TR': '/hizmetler', 'ru-RU': '/uslugi' } },
  solutions: { parent: 'home', paths: { 'de-DE': '/loesungen', 'en-GB': '/solutions', 'tr-TR': '/cozumler', 'ru-RU': '/resheniya' } },
  customers: { parent: 'home', paths: { 'de-DE': '/kundengeschichten', 'en-GB': '/customer-stories', 'tr-TR': '/musteri-hikayeleri', 'ru-RU': '/primery' } },
  resources: { parent: 'home', paths: { 'de-DE': '/ressourcen', 'en-GB': '/resources', 'tr-TR': '/kaynaklar', 'ru-RU': '/materialy' } },
  company: { parent: 'home', paths: { 'de-DE': '/unternehmen', 'en-GB': '/company', 'tr-TR': '/sirket', 'ru-RU': '/o-nas' } },
  trust: { parent: 'home', paths: { 'de-DE': '/trust-center', 'en-GB': '/trust-centre', 'tr-TR': '/guven-merkezi', 'ru-RU': '/centr-doveriya' } },
  support: { parent: 'home', paths: { 'de-DE': '/support', 'en-GB': '/support', 'tr-TR': '/destek', 'ru-RU': '/podderzhka' } },
  contact: { parent: 'home', paths: { 'de-DE': '/kontakt', 'en-GB': '/contact', 'tr-TR': '/iletisim', 'ru-RU': '/kontakty' } },
  privacy: { parent: 'home', paths: { 'de-DE': '/rechtliches/datenschutz', 'en-GB': '/legal/privacy', 'tr-TR': '/yasal/gizlilik', 'ru-RU': '/pravovaya-informaciya/konfidencialnost' } },
  cookies: { parent: 'home', paths: { 'de-DE': '/rechtliches/cookies', 'en-GB': '/legal/cookies', 'tr-TR': '/yasal/cerezler', 'ru-RU': '/pravovaya-informaciya/cookie' } },
  terms: { parent: 'home', paths: { 'de-DE': '/rechtliches/nutzungsbedingungen', 'en-GB': '/legal/terms', 'tr-TR': '/yasal/kullanim-kosullari', 'ru-RU': '/pravovaya-informaciya/usloviya' } },
  accessibility: { parent: 'home', paths: { 'de-DE': '/barrierefreiheit', 'en-GB': '/accessibility', 'tr-TR': '/erisilebilirlik', 'ru-RU': '/dostupnost' } },
  site_map: { parent: 'home', paths: { 'de-DE': '/sitemap', 'en-GB': '/sitemap', 'tr-TR': '/site-haritasi', 'ru-RU': '/karta-sajta' } },
  news: { parent: 'home', paths: { 'de-DE': '/neuigkeiten', 'en-GB': '/news', 'tr-TR': '/haberler', 'ru-RU': '/novosti' } },
  careers: { parent: 'company', paths: { 'de-DE': '/unternehmen/karriere', 'en-GB': '/company/careers', 'tr-TR': '/sirket/kariyer', 'ru-RU': '/o-nas/karera' } },
  partners: { parent: 'company', paths: { 'de-DE': '/unternehmen/partner', 'en-GB': '/company/partners', 'tr-TR': '/sirket/is-ortakligi', 'ru-RU': '/o-nas/partnery' } },
  suppliers: { parent: 'company', paths: { 'de-DE': '/unternehmen/lieferanten', 'en-GB': '/company/suppliers', 'tr-TR': '/sirket/tedarikciler', 'ru-RU': '/o-nas/postavshchiki' } },
  responsibility: { parent: 'company', paths: { 'de-DE': '/unternehmen/verantwortung', 'en-GB': '/company/responsibility', 'tr-TR': '/sirket/sorumluluk', 'ru-RU': '/o-nas/otvetstvennost' } },
  governance: { parent: 'company', paths: { 'de-DE': '/unternehmen/unternehmensfuehrung', 'en-GB': '/company/governance', 'tr-TR': '/sirket/kurumsal-yonetim', 'ru-RU': '/o-nas/upravlenie' } },
  investors: { parent: 'company', paths: { 'de-DE': '/unternehmen/investor-relations', 'en-GB': '/company/investors', 'tr-TR': '/sirket/yatirimci-iliskileri', 'ru-RU': '/o-nas/investoram' } },
  speak_up: { parent: 'company', paths: { 'de-DE': '/unternehmen/hinweisgebersystem', 'en-GB': '/company/speak-up', 'tr-TR': '/sirket/etik-bildirim', 'ru-RU': '/o-nas/soobshchit' } },
  data_processing: {
    parent: 'trust',
    paths: { 'de-DE': '/rechtliches/auftragsverarbeitungsvertrag', 'en-GB': '/legal/data-processing-agreement', 'tr-TR': '/yasal/veri-isleme-sozlesmesi', 'ru-RU': '/pravovaya-informaciya/soglashenie-ob-obrabotke-dannyh' },
  },
  subprocessors: {
    parent: 'trust',
    paths: { 'de-DE': '/rechtliches/unterauftragsverarbeiter', 'en-GB': '/legal/sub-processors', 'tr-TR': '/yasal/alt-veri-isleyenler', 'ru-RU': '/pravovaya-informaciya/subobrabotchiki' },
  },
  service_levels: {
    parent: 'trust',
    paths: { 'de-DE': '/trust-center/service-level', 'en-GB': '/trust-centre/service-levels', 'tr-TR': '/guven-merkezi/hizmet-duzeyi', 'ru-RU': '/centr-doveriya/urovni-servisa' },
  },
  security_questions: {
    parent: 'trust',
    paths: { 'de-DE': '/trust-center/sicherheitsfragen', 'en-GB': '/trust-centre/security-questions', 'tr-TR': '/guven-merkezi/guvenlik-sorulari', 'ru-RU': '/centr-doveriya/voprosy-bezopasnosti' },
  },
  impressum: { parent: 'home', paths: { 'de-DE': '/impressum', 'en-GB': '/legal/imprint', 'tr-TR': '/yasal/kunye', 'ru-RU': '/pravovaya-informaciya/svedeniya-o-kompanii' } },
  thank_you: { parent: 'contact', system: true, paths: { 'de-DE': '/danke', 'en-GB': '/thank-you', 'tr-TR': '/tesekkurler', 'ru-RU': '/spasibo' } },
};

/** Detail templates: collection, listing page and path pattern per locale. */
export const DETAILS = {
  product: { collection: 'products', parent: 'products', paths: { 'de-DE': '/produkte/{slug}', 'en-GB': '/products/{slug}', 'tr-TR': '/urunler/{slug}', 'ru-RU': '/produkty/{slug}' } },
  feature: { collection: 'features', parent: 'platform', paths: { 'de-DE': '/plattform/{slug}', 'en-GB': '/platform/{slug}', 'tr-TR': '/platform/{slug}', 'ru-RU': '/platforma/{slug}' } },
  service: {
    collection: 'services',
    parent: 'services',
    paths: { 'de-DE': '/dienstleistungen/{slug}', 'en-GB': '/services/{slug}', 'tr-TR': '/hizmetler/{slug}', 'ru-RU': '/uslugi/{slug}' },
  },
  solution: { collection: 'solutions', parent: 'solutions', paths: { 'de-DE': '/loesungen/{slug}', 'en-GB': '/solutions/{slug}', 'tr-TR': '/cozumler/{slug}', 'ru-RU': '/resheniya/{slug}' } },
  customer_story: {
    collection: 'stories',
    parent: 'customers',
    paths: { 'de-DE': '/kundengeschichten/{slug}', 'en-GB': '/customer-stories/{slug}', 'tr-TR': '/musteri-hikayeleri/{slug}', 'ru-RU': '/primery/{slug}' },
  },
  resource: { collection: 'resources', parent: 'resources', paths: { 'de-DE': '/ressourcen/{slug}', 'en-GB': '/resources/{slug}', 'tr-TR': '/kaynaklar/{slug}', 'ru-RU': '/materialy/{slug}' } },
  news_item: { collection: 'resources', parent: 'news', paths: { 'de-DE': '/neuigkeiten/{slug}', 'en-GB': '/news/{slug}', 'tr-TR': '/haberler/{slug}', 'ru-RU': '/novosti/{slug}' } },
  job: {
    collection: 'jobs',
    parent: 'careers',
    paths: { 'de-DE': '/unternehmen/karriere/{slug}', 'en-GB': '/company/careers/{slug}', 'tr-TR': '/sirket/kariyer/{slug}', 'ru-RU': '/o-nas/karera/{slug}' },
  },
};

/** Header navigation. Dropdowns hide pages that are not published and disappear when empty. */
export const HEADER = {
  navigation: [
    { id: 'offerings_menu', type: 'dropdown', label: 'header.offerings', pages: ['products', 'platform', 'services'] },
    { id: 'solutions_link', type: 'link', page: 'solutions' },
    { id: 'customers_link', type: 'link', page: 'customers' },
    { id: 'resources_menu', type: 'dropdown', label: 'header.resources', pages: ['resources', 'news', 'support'] },
    {
      id: 'company_menu',
      type: 'dropdown',
      label: 'header.company',
      pages: ['company', 'careers', 'partners', 'suppliers', 'responsibility', 'governance', 'investors'],
    },
  ],
  primary_action: { label: 'header.primary_action', page: 'contact', query: { intent: 'sales' } },
};

/** Footer columns and bottom links. Empty columns are removed. */
export const FOOTER = {
  columns: [
    { id: 'explore', label: 'footer.explore', pages: ['products', 'platform', 'services', 'solutions', 'customers'] },
    { id: 'resources', label: 'footer.resources', pages: ['resources', 'news', 'support'] },
    { id: 'company', label: 'footer.company', pages: ['company', 'careers', 'partners', 'suppliers', 'contact'] },
    { id: 'trust', label: 'footer.trust', pages: ['trust', 'responsibility', 'governance', 'investors', 'speak_up'] },
  ],
  bottom_links: ['privacy', 'cookies', 'terms', 'accessibility', 'site_map', 'impressum'],
};

/** Contact intents and the query fields that carry context to the contact page. */
export const CONTACT_INTENTS = ['sales', 'demo', 'partnership', 'supplier', 'media', 'general'];
export const CONTEXT_FIELDS = ['intent', 'product_id', 'service_id', 'solution_id'];
