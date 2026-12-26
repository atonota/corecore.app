// Consent-gated Google Tag Manager (owner's decision, 26 December 2026). The container loads Google Analytics 4,
// Yandex Metrica and Microsoft Clarity. Nothing loads, and no cookie is set, while the visitor has not decided
// or has allowed neither "Analytics" nor "Marketing". The banner script (src/components/Consent.astro) calls
// startMeasurement() with the container ID from src/site.config.mjs; it follows the "consentchange" event and
// the current window.consent. The 404 page has no banner, so it never loads this module.

import { removeMeasurementCookies } from './measurement-cookies';

/** From src/site.config.mjs (GTM_SCRIPT_URL), set by astro.config.mjs. */
declare const __GTM_SCRIPT_URL__: string;

type Consent = { decided: boolean; analytics: boolean; marketing: boolean };

const value = (on: boolean) => (on ? 'granted' : 'denied');

export function startMeasurement(id: string) {
  const w = window as any;
  let loaded = false;
  let last = '';

  const apply = (state: Consent | undefined) => {
    if (!state) return;
    const analytics = !!state.analytics;
    const marketing = !!state.marketing;
    const key = `${analytics}${marketing}`;
    if (!loaded && !analytics && !marketing) return;
    if (key === last) return;
    last = key;

    if (!loaded) {
      w.dataLayer = w.dataLayer || [];
      // gtag() must push the Arguments object itself, as Google's snippet does.
      w.gtag = function () {
        // eslint-disable-next-line prefer-rest-params
        w.dataLayer.push(arguments);
      };
      w.gtag('consent', 'default', {
        analytics_storage: 'denied',
        ad_storage: 'denied',
        ad_user_data: 'denied',
        ad_personalization: 'denied',
        functionality_storage: 'granted',
        security_storage: 'granted',
        wait_for_update: 500,
      });
    }
    w.gtag('consent', 'update', {
      analytics_storage: value(analytics),
      ad_storage: value(marketing),
      ad_user_data: value(marketing),
      ad_personalization: value(marketing),
    });
    // The container starts (gtm.js) after the consent default and update, before the first consent_update event.
    if (!loaded) w.dataLayer.push({ 'gtm.start': Date.now(), event: 'gtm.js' });
    w.dataLayer.push({ event: 'consent_update', consent_analytics: analytics, consent_marketing: marketing });
    if (!analytics) removeMeasurementCookies();

    if (!loaded) {
      loaded = true;
      const script = document.createElement('script');
      script.async = true;
      script.src = `${__GTM_SCRIPT_URL__}?id=${encodeURIComponent(id)}`;
      document.head.appendChild(script);
    }
  };

  addEventListener('consentchange', (event) => apply((event as CustomEvent<Consent>).detail));
  apply(w.consent);
}
