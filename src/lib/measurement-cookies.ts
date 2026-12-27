// First-party cookies of the measurement tools behind Google Tag Manager: Google Analytics 4 (_ga, _ga_*, _gid),
// the Google conversion linker (_gcl_au), Yandex Metrica (_ym_*) and Microsoft Clarity (_clck, _clsk).
const MEASUREMENT_COOKIE = /^(_ga|_ga_.+|_gid|_gcl_au|_ym_.+|_clck|_clsk)$/;

/** Deletes those cookies on this host and on each parent domain (best effort; the browser ignores invalid domains). */
export function removeMeasurementCookies() {
  const names = document.cookie
    .split(';')
    .map((part) => part.split('=')[0].trim())
    .filter((name) => MEASUREMENT_COOKIE.test(name));
  if (!names.length) return;
  const labels = location.hostname.split('.');
  const domains = [''];
  for (let i = 0; i < labels.length - 1; i++) domains.push(`; domain=.${labels.slice(i).join('.')}`);
  for (const name of names) {
    for (const domain of domains) document.cookie = `${name}=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/${domain}`;
  }
}
