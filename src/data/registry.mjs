// Page registry, header and footer structure from the owner's information architecture
// (BILGI-MIMARISI.yaml and DIL-VE-GILT.md). Labels live in the message files (src/i18n);
// this file holds only ids, paths, hierarchy and order. Nothing here is listed by hand elsewhere.

/** Locales in the owner's order. The first one is the default and source locale. */
export const LOCALES = [
  { code: 'de-DE', prefix: 'de', name: 'Deutsch' },
  { code: 'en-GB', prefix: 'en-gb', name: 'English (UK)' },
  { code: 'tr-TR', prefix: 'tr', name: 'Türkçe' },
];
export const DEFAULT_LOCALE = 'de-DE';
export const LOCALE_CODES = LOCALES.map((l) => l.code);

/** Registry pages: path per locale (empty path = locale home) and the parent page id. */
export const PAGES = {
  home: { parent: null, paths: { 'de-DE': '', 'en-GB': '', 'tr-TR': '' } },
  products: { parent: 'home', paths: { 'de-DE': '/produkte', 'en-GB': '/products', 'tr-TR': '/urunler' } },
  platform: { parent: 'home', paths: { 'de-DE': '/plattform', 'en-GB': '/platform', 'tr-TR': '/platform' } },
  services: { parent: 'home', paths: { 'de-DE': '/dienstleistungen', 'en-GB': '/services', 'tr-TR': '/hizmetler' } },
  solutions: { parent: 'home', paths: { 'de-DE': '/loesungen', 'en-GB': '/solutions', 'tr-TR': '/cozumler' } },
  customers: { parent: 'home', paths: { 'de-DE': '/kundengeschichten', 'en-GB': '/customer-stories', 'tr-TR': '/musteri-hikayeleri' } },
  resources: { parent: 'home', paths: { 'de-DE': '/ressourcen', 'en-GB': '/resources', 'tr-TR': '/kaynaklar' } },
  company: { parent: 'home', paths: { 'de-DE': '/unternehmen', 'en-GB': '/company', 'tr-TR': '/sirket' } },
  trust: { parent: 'home', paths: { 'de-DE': '/trust-center', 'en-GB': '/trust-centre', 'tr-TR': '/guven-merkezi' } },
  support: { parent: 'home', paths: { 'de-DE': '/support', 'en-GB': '/support', 'tr-TR': '/destek' } },
  contact: { parent: 'home', paths: { 'de-DE': '/kontakt', 'en-GB': '/contact', 'tr-TR': '/iletisim' } },
  privacy: { parent: 'home', paths: { 'de-DE': '/rechtliches/datenschutz', 'en-GB': '/legal/privacy', 'tr-TR': '/yasal/gizlilik' } },
  cookies: { parent: 'home', paths: { 'de-DE': '/rechtliches/cookies', 'en-GB': '/legal/cookies', 'tr-TR': '/yasal/cerezler' } },
  terms: { parent: 'home', paths: { 'de-DE': '/rechtliches/nutzungsbedingungen', 'en-GB': '/legal/terms', 'tr-TR': '/yasal/kullanim-kosullari' } },
  accessibility: { parent: 'home', paths: { 'de-DE': '/barrierefreiheit', 'en-GB': '/accessibility', 'tr-TR': '/erisilebilirlik' } },
  site_map: { parent: 'home', paths: { 'de-DE': '/sitemap', 'en-GB': '/sitemap', 'tr-TR': '/site-haritasi' } },
  news: { parent: 'home', paths: { 'de-DE': '/neuigkeiten', 'en-GB': '/news', 'tr-TR': '/haberler' } },
  careers: { parent: 'company', paths: { 'de-DE': '/unternehmen/karriere', 'en-GB': '/company/careers', 'tr-TR': '/sirket/kariyer' } },
  partners: { parent: 'company', paths: { 'de-DE': '/unternehmen/partner', 'en-GB': '/company/partners', 'tr-TR': '/sirket/is-ortakligi' } },
  suppliers: { parent: 'company', paths: { 'de-DE': '/unternehmen/lieferanten', 'en-GB': '/company/suppliers', 'tr-TR': '/sirket/tedarikciler' } },
  responsibility: { parent: 'company', paths: { 'de-DE': '/unternehmen/verantwortung', 'en-GB': '/company/responsibility', 'tr-TR': '/sirket/sorumluluk' } },
  governance: { parent: 'company', paths: { 'de-DE': '/unternehmen/unternehmensfuehrung', 'en-GB': '/company/governance', 'tr-TR': '/sirket/kurumsal-yonetim' } },
  investors: { parent: 'company', paths: { 'de-DE': '/unternehmen/investor-relations', 'en-GB': '/company/investors', 'tr-TR': '/sirket/yatirimci-iliskileri' } },
  speak_up: { parent: 'company', paths: { 'de-DE': '/unternehmen/hinweisgebersystem', 'en-GB': '/company/speak-up', 'tr-TR': '/sirket/etik-bildirim' } },
  data_processing: {
    parent: 'trust',
    paths: { 'de-DE': '/rechtliches/auftragsverarbeitungsvertrag', 'en-GB': '/legal/data-processing-agreement', 'tr-TR': '/yasal/veri-isleme-sozlesmesi' },
  },
  subprocessors: {
    parent: 'trust',
    paths: { 'de-DE': '/rechtliches/unterauftragsverarbeiter', 'en-GB': '/legal/sub-processors', 'tr-TR': '/yasal/alt-veri-isleyenler' },
  },
  service_levels: {
    parent: 'trust',
    paths: { 'de-DE': '/trust-center/service-level', 'en-GB': '/trust-centre/service-levels', 'tr-TR': '/guven-merkezi/hizmet-duzeyi' },
  },
  security_questions: {
    parent: 'trust',
    paths: { 'de-DE': '/trust-center/sicherheitsfragen', 'en-GB': '/trust-centre/security-questions', 'tr-TR': '/guven-merkezi/guvenlik-sorulari' },
  },
  impressum: { parent: 'home', paths: { 'de-DE': '/impressum', 'en-GB': '/legal/imprint', 'tr-TR': '/yasal/kunye' } },
  thank_you: { parent: 'contact', system: true, paths: { 'de-DE': '/danke', 'en-GB': '/thank-you', 'tr-TR': '/tesekkurler' } },
};

/** Detail templates: collection, listing page and path pattern per locale. */
export const DETAILS = {
  product: { collection: 'products', parent: 'products', paths: { 'de-DE': '/produkte/{slug}', 'en-GB': '/products/{slug}', 'tr-TR': '/urunler/{slug}' } },
  feature: { collection: 'features', parent: 'platform', paths: { 'de-DE': '/plattform/{slug}', 'en-GB': '/platform/{slug}', 'tr-TR': '/platform/{slug}' } },
  service: {
    collection: 'services',
    parent: 'services',
    paths: { 'de-DE': '/dienstleistungen/{slug}', 'en-GB': '/services/{slug}', 'tr-TR': '/hizmetler/{slug}' },
  },
  solution: { collection: 'solutions', parent: 'solutions', paths: { 'de-DE': '/loesungen/{slug}', 'en-GB': '/solutions/{slug}', 'tr-TR': '/cozumler/{slug}' } },
  customer_story: {
    collection: 'stories',
    parent: 'customers',
    paths: { 'de-DE': '/kundengeschichten/{slug}', 'en-GB': '/customer-stories/{slug}', 'tr-TR': '/musteri-hikayeleri/{slug}' },
  },
  resource: { collection: 'resources', parent: 'resources', paths: { 'de-DE': '/ressourcen/{slug}', 'en-GB': '/resources/{slug}', 'tr-TR': '/kaynaklar/{slug}' } },
  news_item: { collection: 'resources', parent: 'news', paths: { 'de-DE': '/neuigkeiten/{slug}', 'en-GB': '/news/{slug}', 'tr-TR': '/haberler/{slug}' } },
  job: {
    collection: 'jobs',
    parent: 'careers',
    paths: { 'de-DE': '/unternehmen/karriere/{slug}', 'en-GB': '/company/careers/{slug}', 'tr-TR': '/sirket/kariyer/{slug}' },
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
