// Form definitions. Labels, hints and error texts live in the message files under "form.*".
// In demo mode (no contact_channels.form_endpoint) no control has a name, so nothing is ever sent:
// submitting only opens the thank-you page. With an endpoint the form posts there.

/** Field types: text, email, tel, url, number, textarea, checkbox, radio (with choices). */
export const FORMS = {
  contact: {
    context: true,
    fields: [
      { id: 'intent', type: 'radio', required: true, choices: ['sales', 'demo', 'partnership', 'supplier', 'media', 'general'], initial: 'general' },
      { id: 'name', type: 'text', required: true, autocomplete: 'name' },
      { id: 'email', type: 'email', required: true, autocomplete: 'email' },
      { id: 'company', type: 'text', autocomplete: 'organization' },
      { id: 'phone', type: 'tel', autocomplete: 'tel' },
      { id: 'team_size', type: 'number', intents: ['sales', 'demo'] },
      { id: 'partner_type', type: 'text', intents: ['partnership'] },
      { id: 'offering', type: 'text', intents: ['supplier'] },
      { id: 'publication', type: 'text', intents: ['media'] },
      { id: 'message', type: 'textarea', required: true },
      { id: 'consent', type: 'checkbox', required: true },
    ],
  },
  support: {
    fields: [
      { id: 'topic', type: 'radio', required: true, choices: ['technical', 'account', 'billing'], initial: 'technical' },
      { id: 'name', type: 'text', required: true, autocomplete: 'name' },
      { id: 'email', type: 'email', required: true, autocomplete: 'email' },
      { id: 'site', type: 'url' },
      { id: 'message', type: 'textarea', required: true },
    ],
  },
  speak_up: {
    fields: [
      { id: 'category', type: 'radio', required: true, choices: ['fraud', 'conduct', 'data_protection', 'other'], initial: 'other' },
      { id: 'description', type: 'textarea', required: true },
      { id: 'anonymous', type: 'checkbox' },
      { id: 'reply_email', type: 'email', hiddenWhen: 'anonymous', autocomplete: 'email' },
    ],
  },
  application: {
    fields: [
      { id: 'name', type: 'text', required: true, autocomplete: 'name' },
      { id: 'email', type: 'email', required: true, autocomplete: 'email' },
      { id: 'profile', type: 'url' },
      { id: 'message', type: 'textarea', required: true },
      { id: 'consent', type: 'checkbox', required: true },
    ],
  },
};
