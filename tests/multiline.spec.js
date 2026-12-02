import fs from 'node:fs';
import { test } from './fixtures.js';
import { rm, record, BASE } from './helpers.js';

const TEXT2 = 'first line\nsecond line';
const FIXTURES = [
  { name: 'plain-textarea', url: '/plain-textarea.html', target: '#box' },
  { name: 'plain-contenteditable', url: '/plain-contenteditable.html', target: '#box' },
  { name: 'react-textarea', url: '/react-textarea.html', target: '#box' },
  { name: 'owned-contenteditable', url: '/owned-contenteditable.html', target: '#box' },
  { name: 'lexical', url: '/lexical.html', target: '#box', dist: 'lexical' },
  { name: 'quill', url: '/quill.html', target: '#box .ql-editor', dist: 'quill' },
  { name: 'tiptap', url: '/tiptap.html', target: '#box .ProseMirror', dist: 'tiptap' },
  { name: 'draft-js', url: '/draft.html', target: '#root .public-DraftEditor-content', dist: 'draft' },
];

// Measured, not asserted: multi-line behaviour differs a lot between editors.
for (const fx of FIXTURES) {
  test('multiline / ' + fx.name, async ({ page }) => {
    if (fx.dist && !fs.existsSync('fixtures/dist/' + fx.dist + '.js')) test.skip(true, 'not built');
    await page.goto(BASE + fx.url);
    await page.waitForSelector(fx.target, { timeout: 8000 });
    const res = await rm(page, 'rm-insert', { selector: fx.target, text: TEXT2, strategy: 'auto', signal: '#send' });
    await page.waitForTimeout(200);
    const model = await page.evaluate(() => (typeof window.__model === 'function' ? window.__model() : null));
    const dom = await page.evaluate((sel) => { const e = document.querySelector(sel); return e ? (e.value !== undefined ? e.value : e.innerText) : null; }, fx.target);
    const squash = (s) => String(s).split('\r\n').join('\n').replace(/\n+/g, '\n').trim();
    record('multiline.jsonl', {
      fixture: fx.name,
      ok: !!res.ok,
      used: res.used || null,
      seq: (res.tried || []).map((t) => t.s + (t.ok ? '+' : '-')).join(','),
      modelOk: model === null ? null : squash(model) === TEXT2,
      domOk: dom === null ? null : squash(dom) === TEXT2,
    });
  });
}
