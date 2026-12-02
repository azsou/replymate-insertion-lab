import { test, expect } from './fixtures.js';
import { rm, record, BASE } from './helpers.js';

const TEXT = 'Hello 你好 😀 reply';
const STRATEGIES = ['native-setter', 'exec-command', 'paste', 'before-input', 'direct-dom', 'auto'];
const FIXTURES = [
  ['plain-textarea', '/plain-textarea.html'],
  ['plain-contenteditable', '/plain-contenteditable.html'],
  ['react-textarea', '/react-textarea.html'],
  ['owned-contenteditable', '/owned-contenteditable.html'],
];

for (const [name, url] of FIXTURES) {
  for (const strategy of STRATEGIES) {
    test(name + ' / ' + strategy, async ({ page }) => {
      await page.goto(BASE + url);
      await page.waitForSelector('#box');
      const res = await rm(page, 'rm-insert', { selector: '#box', text: TEXT, strategy });
      await page.waitForTimeout(150);
      const appState = await page.locator('#send').isEnabled();
      const sent = await page.evaluate(() => window.__sent || 0);
      record('matrix.jsonl', { fixture: name, strategy, readbackOk: !!res.ok, appState, used: res.used || null, sent, tried: res.tried });
      expect(sent).toBe(0);
      if (strategy === 'auto') {
        expect(res.ok).toBe(true);
        expect(appState).toBe(true);
      }
    });
  }
}
