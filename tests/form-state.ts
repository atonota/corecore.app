// The site has two contact states (src/site.config.mjs, CONTACT_CHANNELS.form_endpoint). Without an
// endpoint every page shows the e-mail address in place of a form; with one it shows the real form.
// The normal run (npm run build, npx playwright test) checks the e-mail state. "npm run test:form"
// builds the site with an endpoint into dist-form and runs the tests marked @form there.
import { CONTACT_CHANNELS } from '../src/site.config.mjs';
import { model } from './helpers';

export const FORM_ENDPOINT: string = CONTACT_CHANNELS.form_endpoint;
export const FORM_ON = Boolean(FORM_ENDPOINT);
export const NEEDS_FORM = 'Needs the form: run "npm run test:form".';
export const MAIL_ONLY = 'Only while no form endpoint is set.';
export const MAIL = 'support@corecore.app';
export const LOCALES = ['de-DE', 'en-GB', 'tr-TR'] as const;

/** Address of a registry page in one language, relative to the site base. */
export const pagePath = (id: string, locale: string): string => model.get(`page:${id}`, locale).url;
