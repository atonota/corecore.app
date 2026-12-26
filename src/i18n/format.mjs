// Locale formatting through Intl. Shared by the site and the tests so both expect the same output.

/** Long dates with the weekday, for example "Montag, 30. November 2026" or "30 Kasım 2026 Pazartesi". */
export const DATE_OPTIONS = { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' };

/** Format an ISO date ("2026-11-30") for a locale. */
export function formatDate(locale, iso) {
  const [y, m, d] = iso.split('-').map(Number);
  return new Intl.DateTimeFormat(locale, DATE_OPTIONS).format(new Date(Date.UTC(y, m - 1, d)));
}

export function formatNumber(locale, value) {
  return new Intl.NumberFormat(locale).format(value);
}

/**
 * Plan prices are always in US dollars, the currency the product stores its plans in.
 * The language never changes the currency. The ISO code ("400 USD", "USD 400") is shown
 * instead of "$", because "$" alone does not say which dollar.
 */
export function formatPrice(locale, value) {
  return new Intl.NumberFormat(locale, { style: 'currency', currency: 'USD', currencyDisplay: 'code', maximumFractionDigits: 0 }).format(value);
}

/** Pseudo-localisation: accented letters and about 40 percent more length, placeholders kept. */
const ACCENTS = {
  a: 'á', b: 'ƀ', c: 'ç', d: 'ð', e: 'é', f: 'ƒ', g: 'ĝ', h: 'ĥ', i: 'í', j: 'ĵ', k: 'ķ', l: 'ļ', m: 'ɱ',
  n: 'ñ', o: 'ö', p: 'þ', r: 'ŕ', s: 'š', t: 'ţ', u: 'ü', w: 'ŵ', y: 'ý', z: 'ž',
  A: 'Á', C: 'Ç', D: 'Ð', E: 'É', G: 'Ĝ', H: 'Ĥ', I: 'Í', K: 'Ķ', L: 'Ļ', N: 'Ñ', O: 'Ö', R: 'Ŕ', S: 'Š', T: 'Ţ', U: 'Ü', Z: 'Ž',
};
const PAD = ['ŵöŕð', 'ļöñĝ', 'ţéxţ', 'šţŕéţçĥ', 'ĝŕöŵ'];

export function pseudo(message) {
  const parts = message.split(/(\{\w+\})/);
  const accented = parts.map((p) => (/^\{\w+\}$/.test(p) ? p : p.replace(/[A-Za-z]/g, (c) => ACCENTS[c] || c))).join('');
  const target = Math.ceil(message.length * 0.4);
  const pad = [];
  let length = 0;
  for (let i = 0; length < target; i++) {
    const word = PAD[i % PAD.length];
    pad.push(word);
    length += word.length + 1;
  }
  return `[${accented} ${pad.join(' ')}]`;
}
