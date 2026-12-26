// HowTo data for the knowledge base guides: the guides the support page links to, and the numbered lists in
// their bodies. Shared by the JSON-LD (src/lib/seo.ts), the answer-engine check and the tests.

/**
 * Sections of a guide body that a HowTo may describe: a heading followed by a numbered list.
 * Heading ids follow renderRich in src/lib/text.mjs ("abschnitt-1" for the first heading of the body).
 * Only the first numbered list of each heading counts; steps keep their Markdown.
 * @param {string} body
 * @returns {{ heading: string, id: string, steps: string[] }[]}
 */
export function howToSections(body) {
  const out = [];
  let current = null;
  let count = 0;
  let state = 'before'; // before the list of this heading, inside it, or after it
  for (const raw of String(body ?? '').split('\n')) {
    const line = raw.trim();
    const heading = line.match(/^#{1,6}\s+(.*)$/);
    const numbered = line.match(/^\d+\.\s+(.*)$/);
    if (heading) {
      count += 1;
      current = { heading: heading[1], id: `abschnitt-${count}`, steps: [] };
      out.push(current);
      state = 'before';
    } else if (numbered && current && state !== 'after') {
      current.steps.push(numbered[1]);
      state = 'in';
    } else if (state === 'in') {
      state = 'after';
    }
  }
  return out.filter((s) => s.steps.length).map(({ heading, id, steps }) => ({ heading, id, steps }));
}

/** Knowledge base guides: the resources the support page links to, in every published language. */
export function knowledgeBase(model) {
  const support = model.routes.find((r) => r.key === 'page:support')?.record;
  const ids = new Set();
  for (const tr of Object.values(support?.translations ?? {})) {
    for (const s of tr.sections ?? []) for (const item of s.items ?? []) if (item.link?.to?.startsWith('resource:')) ids.add(item.link.to.split('#')[0]);
  }
  return model.routes.filter((r) => ids.has(r.key) && !r.noindex);
}

/** The first sentence of a step: its short name in the HowTo data. */
export const firstSentence = (text) => text.split(/(?<=[.!?])\s+/)[0];
