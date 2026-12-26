// Interface strings. One message file per locale with the same flat keys.
// Whole sentences with named placeholders; no sentence is built by concatenation.
import de from './de-DE.json';
import en from './en-GB.json';
import tr from './tr-TR.json';
import ru from './ru-RU.json';
import { formatNumber, pseudo } from './format.mjs';

const MESSAGES = { 'de-DE': de, 'en-GB': en, 'tr-TR': tr, 'ru-RU': ru };
// Build flag for the pseudo-localisation test build (PSEUDO_LOCALE=1).
const PSEUDO = process.env.PSEUDO_LOCALE === '1';

export const isPseudo = () => PSEUDO;

/** Look up a message and fill its {named} placeholders. A missing key fails the build. */
export function t(locale, key, vars = {}) {
  const raw = MESSAGES[locale]?.[key];
  if (typeof raw !== 'string' || raw === '') throw new Error(`Missing message "${key}" for ${locale}`);
  const text = PSEUDO ? pseudo(raw) : raw;
  return text.replace(/\{(\w+)\}/g, (_, name) => {
    if (!(name in vars)) throw new Error(`Message "${key}" (${locale}) needs {${name}}`);
    return String(vars[name]);
  });
}

/**
 * Plural-aware lookup: uses "<key>.<category>" chosen by Intl.PluralRules for the locale. Each language has its own
 * categories (German, English and Turkish: one and other; Russian: one, few, many and other). A message file holds
 * every category its language needs (tests/i18n.spec.ts checks it); "other" is the fallback.
 */
export function tp(locale, key, count, vars = {}) {
  const category = new Intl.PluralRules(locale).select(count);
  const full = `${key}.${category}` in MESSAGES[locale] ? `${key}.${category}` : `${key}.other`;
  return t(locale, full, { ...vars, count: formatNumber(locale, count) });
}
