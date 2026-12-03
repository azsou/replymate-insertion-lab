import fs from 'node:fs';
import { test } from './fixtures.js';
import { rm, record } from './helpers.js';

const BASE = 'http://127.0.0.1:4173';
const NEW_TEXT = 'NEW reply text';
const CASES = [
  ['plain-textarea', '/plain-textarea.html', '#box', null],
  ['plain-contenteditable', '/plain-contenteditable.html', '#box', null],
  ['lexical', '/lexical.html', '#box', 'lexical'],
  ['quill', '/quill.html', '#box .ql-editor', 'quill'],
  ['tiptap', '/tiptap.html', '#box .ProseMirror', 'tiptap'],
  ['draft', '/draft.html', '#root .public-DraftEditor-content', 'draft'],
  ['slate', '/slate.html', '[data-slate-editor=true]', 'slate'],
];

function read(sel) {
  const el = document.querySelector(sel);
  if (!el) return '(no element)';
  return String(el.value !== undefined ? el.value : el.innerText || el.textContent || '');
}

async function open(page, fx) {
  const [, url, target, dist] = fx;
  if (dist && !fs.existsSync('fixtures/dist/' + dist + '.js')) return false;
  await page.goto(BASE + url);
  await page.waitForSelector(target);
  await page.waitForTimeout(400);
  await page.click(target);
  return true;
}

function one(s) {
  return String(s).split('\n').join(' / ').slice(0, 120);
}

for (const fx of CASES) {
  const [name, , target] = fx;

  test('edge existing-content / ' + name, async ({ page }) => {
    if (!(await open(page, fx))) { record('edge.jsonl', { case: 'existing-content', fixture: name, result: 'NOT_BUILT' }); test.skip(true, 'not built'); }
    await page.keyboard.type('old text');
    await page.waitForTimeout(200);
    const before = await page.evaluate(read, target);
    const res = await rm(page, 'rm-insert', { selector: target, text: NEW_TEXT, strategy: 'auto', signal: '#send' });
    await page.waitForTimeout(300);
    const after = await page.evaluate(read, target);
    const kind = after.indexOf('old text') < 0 ? 'replaced' : 'APPENDED-OR-KEPT';
    record('edge.jsonl', { case: 'existing-content', fixture: name, result: kind + ' | before="' + one(before) + '" after="' + one(after) + '" ok=' + res.ok + ' used=' + res.used });
  });

  test('edge long-text / ' + name, async ({ page }) => {
    if (!(await open(page, fx))) { record('edge.jsonl', { case: 'long-text', fixture: name, result: 'NOT_BUILT' }); test.skip(true, 'not built'); }
    let long = '';
    while (long.length < 4000) long += 'abc def ghi \u4f60\u597d\u4e16\u754c ';
    const res = await rm(page, 'rm-insert', { selector: target, text: long, strategy: 'auto', signal: '#send' });
    await page.waitForTimeout(300);
    const after = await page.evaluate(read, target);
    record('edge.jsonl', { case: 'long-text(' + long.length + ')', fixture: name, result: 'ok=' + res.ok + ' used=' + res.used + ' finalLen=' + after.length });
  });

  test('edge ime-composing / ' + name, async ({ page }) => {
    if (!(await open(page, fx))) { record('edge.jsonl', { case: 'ime-composing', fixture: name, result: 'NOT_BUILT' }); test.skip(true, 'not built'); }
    let note = '';
    try {
      const client = await page.context().newCDPSession(page);
      await client.send('Input.imeSetComposition', { text: 'nihao', selectionStart: 5, selectionEnd: 5 });
      await page.waitForTimeout(150);
      const mid = await page.evaluate(read, target);
      const res = await rm(page, 'rm-insert', { selector: target, text: NEW_TEXT, strategy: 'auto', signal: '#send' });
      await page.waitForTimeout(300);
      const afterInsert = await page.evaluate(read, target);
      await client.send('Input.insertText', { text: '\u4f60\u597d' });
      await page.waitForTimeout(200);
      const afterCommit = await page.evaluate(read, target);
      note = 'duringIME="' + one(mid) + '" afterInsert="' + one(afterInsert) + '" afterCommit="' + one(afterCommit) + '" ok=' + res.ok + ' used=' + res.used;
    } catch (e) {
      note = 'ERROR ' + String(e && e.message || e).slice(0, 160);
    }
    record('edge.jsonl', { case: 'ime-composing', fixture: name, result: note });
  });
}
