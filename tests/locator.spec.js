import { test, expect } from './fixtures.js';
import { rm, record, BASE } from './helpers.js';

const SCEN = {
  baseline: { fn: () => {}, expect: 'ok (real)', mustOk: true },
  A_classes_and_wrappers: {
    fn: () => {
      const r = document.getElementById('real');
      r.className = 'zz-' + Math.random().toString(36).slice(2, 9);
      const w1 = document.createElement('div');
      const w2 = document.createElement('section');
      r.parentElement.insertBefore(w1, r);
      w1.appendChild(w2);
      w2.appendChild(r);
    },
    expect: 'ok (real)',
    mustOk: true,
  },
  B_testid_changed: {
    fn: () => { document.getElementById('real').setAttribute('data-testid', 'composer_v2'); },
    expect: 'ok (real), lower score',
    mustOk: true,
  },
  C_aria_and_testid_removed: {
    fn: () => {
      const r = document.getElementById('real');
      r.removeAttribute('aria-label');
      r.removeAttribute('data-testid');
    },
    expect: 'safe fail (not ok, ask user to re-pick)',
  },
  D_duplicate_clone: {
    fn: () => {
      const r = document.getElementById('real');
      const c = r.cloneNode(true);
      c.id = 'clone';
      r.parentElement.appendChild(c);
    },
    expect: 'ambiguous',
    mustAmbiguous: true,
  },
  E_real_removed: {
    fn: () => { document.getElementById('real').remove(); },
    expect: 'notfound (never decoy)',
    mustNotOk: true,
  },
};

for (const k of Object.keys(SCEN)) {
  test('locator / ' + k, async ({ page }) => {
    await page.goto(BASE + '/picker.html');
    await page.waitForSelector('#real');
    await rm(page, 'rm-pick-start', {});
    await page.locator('#real').click();
    await page.waitForFunction(() => {
      const v = document.documentElement.getAttribute('data-rm-picked');
      return v && v !== 'cancel';
    });
    const picked = JSON.parse(await page.evaluate(() => document.documentElement.getAttribute('data-rm-picked')));
    await page.evaluate(SCEN[k].fn);
    const r = await rm(page, 'rm-relocate', { loc: picked });
    record('locator.jsonl', { scenario: k, status: r.status, ratio: r.ratio, gap: r.gap, id: r.id, expect: SCEN[k].expect });
    expect(r.id === 'decoy' && r.status === 'ok').toBe(false);
    if (SCEN[k].mustOk) { expect(r.status).toBe('ok'); expect(r.id).toBe('real'); }
    if (SCEN[k].mustAmbiguous) expect(r.status).toBe('ambiguous');
    if (SCEN[k].mustNotOk) expect(r.status).not.toBe('ok');
  });
}
