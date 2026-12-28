// Names a visitor brings to the contact page (?intent=…&product_id=…): the topics and the titles of the
// published records in one language. The form and the e-mail link share them.
import { CONTACT_INTENTS } from '../data/registry.mjs';
import { t } from '../i18n/index.mjs';
import { getModel } from './site';
import { fill } from './text.mjs';

export async function contactContext(locale: string) {
  const model = await getModel();
  const titles = (type: string) => Object.fromEntries(model.children(type, locale).map((r) => [r.id, fill(r.tr.title)]));
  return {
    intents: Object.fromEntries(CONTACT_INTENTS.map((c) => [c, t(locale, `contact.intent.${c}`)])),
    product_id: titles('product'),
    service_id: titles('service'),
    solution_id: titles('solution'),
    item: t(locale, 'contact.context_item', { title: '{title}' }),
    intent: t(locale, 'contact.context_intent', { intent: '{intent}' }),
  };
}
