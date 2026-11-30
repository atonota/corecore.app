// Page registry: header navigation, footer groups and the page list used by tests.
// Paths are relative to the site base and end with a slash.

/** Main navigation in the header. */
export const MAIN_NAV = [
  { path: 'uygulamalar/', label: 'Uygulamalar' },
  { path: 'ozellikler/', label: 'Özellikler' },
  { path: 'guvenlik-ve-uyum/', label: 'Güvenlik' },
  { path: 'fiyatlandirma/', label: 'Fiyatlandırma' },
  { path: 'kurumsal/', label: 'Kurumsal' },
  { path: 'sss/', label: 'SSS' },
];

/** Footer link groups. External links carry `external: true`. */
export const FOOTER_GROUPS = [
  {
    title: 'Ürün',
    links: [
      { path: 'uygulamalar/', label: 'Uygulamalar' },
      { path: 'ozellikler/', label: 'Özellikler' },
      { path: 'guvenlik-ve-uyum/', label: 'Güvenlik ve uyum' },
      { path: 'fiyatlandirma/', label: 'Fiyatlandırma' },
      { path: 'kurumsal/', label: 'Kurumsal' },
    ],
  },
  {
    title: 'Proje',
    links: [
      { path: 'hakkimizda/', label: 'Hakkımızda' },
      { path: 'iletisim/', label: 'İletişim' },
      { path: 'sss/', label: 'Sık sorulan sorular' },
    ],
  },
  {
    title: 'Yasal',
    links: [
      { path: 'yasal/gizlilik/', label: 'Gizlilik' },
      { path: 'yasal/cerez/', label: 'Çerez politikası' },
      { path: 'yasal/kullanim-kosullari/', label: 'Kullanım koşulları' },
      { path: 'yasal/kvkk-aydinlatma/', label: 'KVKK aydınlatma metni' },
    ],
  },
];

/** Every content page of the site, in reading order. */
export const ALL_PAGES = [
  { path: '', title: 'Ana sayfa' },
  { path: 'uygulamalar/', title: 'Uygulamalar' },
  { path: 'ozellikler/', title: 'Özellikler' },
  { path: 'guvenlik-ve-uyum/', title: 'Güvenlik ve uyum' },
  { path: 'fiyatlandirma/', title: 'Fiyatlandırma' },
  { path: 'kurumsal/', title: 'Kurumsal' },
  { path: 'sss/', title: 'Sık sorulan sorular' },
  { path: 'hakkimizda/', title: 'Hakkımızda' },
  { path: 'iletisim/', title: 'İletişim' },
  { path: 'yasal/gizlilik/', title: 'Gizlilik' },
  { path: 'yasal/cerez/', title: 'Çerez politikası' },
  { path: 'yasal/kullanim-kosullari/', title: 'Kullanım koşulları' },
  { path: 'yasal/kvkk-aydinlatma/', title: 'KVKK aydınlatma metni' },
];
