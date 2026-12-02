import { test, expect } from './fixtures.js';
import { rm, record, BASE } from './helpers.js';

const SC = {
  shadow_baseline: () => {},
  shadow_classes_changed: () => {
    const r = document.getElementById('host').shadowRoot.getElementById('real');
    r.className = 'zz-' + Math.random().toString(36).slice(2, 9);
  },
};

for (const k of Object.keys(SC)) {
  test('locator / ' + k, async ({ page }) => {
    await page.goto(BASE + '/picker-shadow.html');
    await page.waitForSelector('#real');
    await rm(page, 'rm-pick-start', {});
    await page.locator('#real').click();
    await page.waitForFunction(() => {
      const v = document.documentElement.getAttribute('data-rm-picked');
      return v && v !== 'cancel';
    });
    const picked = JSON.parse(await page.evaluate(() => document.documentElement.getAttribute('data-rm-picked')));
    await page.evaluate(SC[k]);
    const r = await rm(page, 'rm-relocate', { loc: picked });
    record('locator.jsonl', { scenario: k, status: r.status, ratio: r.ratio, gap: r.gap, id: r.id, expect: 'ok (real) through open shadow root' });
    expect(r.status).toBe('ok');
    expect(r.id).toBe('real');
  });
}
