// E-mail links that stand in for the forms while CONTACT_CHANNELS.form_endpoint is empty (owner's decision,
// 27 December 2026). The subject carries the visitor's topic, so it also works without JavaScript.
import { CONTACT_CHANNELS, PRODUCT_NAME } from '../site.config.mjs';

/** True while a form has somewhere to send to. Without it no page may show a form. */
export const HAS_FORM = Boolean(CONTACT_CHANNELS.form_endpoint);

/** The address people write to. */
export const MAIL = CONTACT_CHANNELS.email;

/** Every subject starts with the product name, so the message is easy to find on both sides. */
export const SUBJECT_START = `${PRODUCT_NAME}: `;

/** E-mail link, optionally with a subject made of the given parts. */
export const mailHref = (...subject) => {
  const parts = subject.filter(Boolean);
  return `mailto:${MAIL}${parts.length ? `?subject=${encodeURIComponent(SUBJECT_START + parts.join(', '))}` : ''}`;
};

/**
 * Texts for the state without a form. A translation may hold a `mail` block with its own title, summary and
 * body, a section one with its own heading and intro. While no form endpoint is set, they replace the texts written for the form.
 */
export const contactState = (record, hasForm = HAS_FORM) => {
  const pick = ({ mail, ...rest }) => (mail && !hasForm ? { ...rest, ...mail } : rest);
  const tr = pick(record);
  return tr.sections ? { ...tr, sections: tr.sections.map(pick) } : tr;
};

/** Name of a page in menus and breadcrumbs. Without a form the thank-you page thanks nobody. */
export const labelKey = (id) => `page.${id === 'thank_you' && !HAS_FORM ? 'write_us' : id}`;

// The approved sentence that is wrong as soon as a form really sends data.
const NO_FORM = /derzeit kein Formular|no form on this website|bugün form yoktur/;

/**
 * The privacy notice is a legal text, so no wording is made up here for a form that sends data: a build with a
 * real endpoint stops until the owner has approved one. The reserved host form.example belongs to the test build
 * (npm run test:form), which is never published.
 */
export function assertPrivacyFitsForm(pages, endpoint = CONTACT_CHANNELS.form_endpoint) {
  if (!endpoint || new URL(endpoint).hostname === 'form.example') return;
  const privacy = pages.find((p) => p.id === 'privacy');
  const wrong = Object.entries(privacy.translations).filter(([, tr]) => NO_FORM.test(tr.body ?? '')).map(([locale]) => locale);
  if (wrong.length) throw new Error(`form_endpoint is set, but the privacy notice still says there is no form (${wrong.join(', ')}). Change src/content/pages/privacy.yaml first.`);
}
