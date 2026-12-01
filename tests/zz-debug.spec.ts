import { test } from '@playwright/test';
import { writeFileSync } from 'node:fs';
test('probe', async ({ page }) => {
  const out: string[] = [];
  await page.goto('de');
  await page.emulateMedia({ colorScheme: 'dark' });
  await page.waitForTimeout(1500);
  out.push('--- animations', ...(await page.evaluate(() => document.getAnimations().map((a: any) => { const t = a.effect?.target as HTMLElement; return `${a.transitionProperty} ${t?.className} ${t?.getAttribute('href')} vis=${getComputedStyle(t).visibility} ${a.playState} ${a.currentTime}`; }))));
  await page.emulateMedia({ colorScheme: 'light' });
  await page.setViewportSize({ width: 320, height: 568 });
  await page.addStyleTag({ content: 'html { font-size: 200% !important; }' });
  await page.waitForTimeout(300);
  out.push('--- overflow 320 200%', `sw=${await page.evaluate(() => document.documentElement.scrollWidth)}`);
  out.push(...(await page.evaluate(() => Array.from(document.querySelectorAll('body *')).filter((e) => !e.closest('.table-wrap') && (e.getBoundingClientRect().right > 322 || (e.scrollWidth > e.clientWidth + 1 && getComputedStyle(e).overflowX === 'visible' && e.clientWidth > 0))).slice(0, 25).map((e) => `${e.tagName}.${(e as HTMLElement).className} r=${Math.round(e.getBoundingClientRect().right)} sw=${e.scrollWidth} cw=${e.clientWidth} ${(e.textContent || '').trim().slice(0, 25)}`))));
  writeFileSync('.tmp/probe.txt', out.join('\n'));
});
