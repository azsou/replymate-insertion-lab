import fs from 'node:fs';

export const BASE = 'http://127.0.0.1:4173';

export async function rm(page, evt, payload) {
  await page.evaluate(([e, p]) => {
    const h = document.documentElement;
    h.removeAttribute('data-rm-result');
    h.setAttribute('data-rm-cmd', JSON.stringify(p));
    document.dispatchEvent(new Event(e));
  }, [evt, payload]);
  await page.waitForFunction(() => document.documentElement.hasAttribute('data-rm-result'), null, { timeout: 5000 });
  const s = await page.evaluate(() => document.documentElement.getAttribute('data-rm-result'));
  return JSON.parse(s);
}

export function record(file, rec) {
  fs.mkdirSync('results', { recursive: true });
  fs.appendFileSync('results/' + file, JSON.stringify(rec) + '\n');
}
