import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { parse } from 'yaml';

const record = path => parse(readFileSync(`src/content/${path}.yaml`, 'utf8'));

for (const [locale, planned, unavailable] of [
  ['de-DE', 'Entwicklungsaufgaben', 'noch nicht verfügbar'],
  ['en-GB', 'development tasks', 'not yet available'],
  ['tr-TR', 'geliştirme görevlerini', 'henüz kullanıma'],
]) {
  test(`product plan separates development from availability in ${locale}`, () => {
    assert.equal(record('products/hrms-tr').stage, 'progress');
    for (const page of ['products/crm', 'products/webshop', 'pages/products', 'pages/support', 'solutions/handel']) {
      const item = record(page);
      const text = JSON.stringify(item.translations[locale]);
      if (page.startsWith('products/')) assert.equal(item.stage, 'planned');
      if (page.includes('products')) assert.ok(text.includes(planned), page);
      assert.ok(text.includes(unavailable), page);
      assert.doesNotMatch(text, /keine Aufgaben|no tasks|görev yok|noch keinen Code|no code for|henüz kod yok|henüz kodda yok|not in the code yet|noch nicht im Code/i);
    }
  });
}
