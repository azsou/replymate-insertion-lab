import fs from 'node:fs';
import { test, expect } from './fixtures.js';
import { rm, record, BASE } from './helpers.js';

const TEXT = 'Hello 你好 😀 reply';
const STRATEGIES = ['native-setter', 'exec-command', 'paste', 'before-input', 'direct-dom', 'auto'];
// guaranteed: auto MUST verify OK here. Real editors are measured, not asserted (only false positives are asserted).
const FIXTURES = [
  { name: 'plain-textarea', url: '/plain-textarea.html', target: '#box', guaranteed: true },
  { name: 'plain-contenteditable', url: '/plain-contenteditable.html', target: '#box', guaranteed: true },
  { name: 'react-textarea', url: '/react-textarea.html', target: '#box', guaranteed: true, dist: 'react-textarea' },
  { name: 'owned-contenteditable', url: '/owned-contenteditable.html', target: '#box', guaranteed: true },
  { name: 'lexical', url: '/lexical.html', target: '#box', dist: 'lexical' },
  { name: 'quill', url: '/quill.html', target: '#box .ql-editor', dist: 'quill' },
  { name: 'tiptap', url: '/tiptap.html', target: '#box .ProseMirror', dist: 'tiptap' },
  { name: 'draft-js', url: '/draft.html', target: '#root .public-DraftEditor-content', dist: 'draft' },
  // Draft.js wearing the selectors observed on real X (data-testid tweetTextarea_0 / tweetButtonInline)
  { name: 'draft-x-like', url: '/x-like.html', target: '[data-testid="tweetTextarea_0"]', signal: '[data-testid="tweetButtonInline"]', dist: 'xlike' },
  { name: 'slate', url: '/slate.html', target: '[data-slate-editor="true"]', dist: 'slate' },
];

for (const fx of FIXTURES) {
  for (const strategy of STRATEGIES) {
    test(fx.name + ' / ' + strategy, async ({ page }) => {
      if (fx.dist && !fs.existsSync('fixtures/dist/' + fx.dist + '.js')) {
        record('matrix.jsonl', { fixture: fx.name, strategy, status: 'NOT_BUILT' });
        test.skip(true, 'fixture not built');
      }
      page.on('pageerror', (e) => record('pageerrors.jsonl', { fixture: fx.name, strategy, error: String(e.message).slice(0, 200) }));
      await page.goto(BASE + fx.url);
      await page.waitForSelector(fx.target, { timeout: 8000 });
      const res = await rm(page, 'rm-insert', { selector: fx.target, text: TEXT, strategy, signal: fx.signal || '#send' });
      await page.waitForTimeout(200);
      const appState = await page.locator('#send').isEnabled();
      const sent = await page.evaluate(() => window.__sent || 0);
      const model = await page.evaluate(() => (typeof window.__model === 'function' ? window.__model() : null));
      const modelOk = model === null ? null : String(model).trim() === TEXT;
      const t0 = (res.tried || [])[0] || {};
      const readbackOk = strategy === 'auto' ? !!res.ok : !!t0.rb;
      record('matrix.jsonl', {
        fixture: fx.name, strategy, readbackOk, appState, modelOk,
        used: res.used || null, fallback: res.fallback || null, sent,
        seq: (res.tried || []).map((t) => t.s + (t.ok ? '+' : '-')).join(','),
      });
      expect(sent).toBe(0);
      // never lie: if the ladder says OK, the app state and the editor model must agree
      if (strategy === 'auto' && res.ok) {
        expect(appState).toBe(true);
        if (modelOk !== null) expect(modelOk).toBe(true);
      }
      if (strategy === 'auto' && fx.guaranteed) {
        expect(res.ok).toBe(true);
      }
    });
  }
}
