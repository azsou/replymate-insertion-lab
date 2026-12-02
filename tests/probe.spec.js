import { test as base, chromium, expect } from '@playwright/test';
import path from 'node:path';
import fs from 'node:fs';

const BASE = 'http://127.0.0.1:4173';
const test = base.extend({
  context: async ({}, use) => {
    const ext = path.resolve('extension-probe-social');
    const ctx = await chromium.launchPersistentContext('', { channel: 'chromium', args: ['--disable-extensions-except=' + ext, '--load-extension=' + ext] });
    await use(ctx);
    await ctx.close();
  },
});

// [name, fixture url, editor selector, expected rung, needs dist bundle]
const CASES = [
  ['plain-textarea', '/plain-textarea.html', '#box', 'native-setter', null],
  ['react-textarea', '/react-textarea.html', '#box', 'native-setter', 'react-textarea'],
  ['plain-contenteditable', '/plain-contenteditable.html', '#box', 'exec-command', null],
  ['owned-contenteditable', '/owned-contenteditable.html', '#box', 'paste', null],
  ['lexical', '/lexical.html', '#box', 'paste', 'lexical'],
  ['quill', '/quill.html', '#box .ql-editor', 'paste', 'quill'],
  ['tiptap', '/tiptap.html', '#box .ProseMirror', 'paste', 'tiptap'],
  ['draft', '/draft.html', '#root .public-DraftEditor-content', 'paste', 'draft'],
  ['slate', '/slate.html', '[data-slate-editor=true]', 'before-input', 'slate'],
];

for (const [name, url, target, rung, dist] of CASES) {
  test('probe v3 on mocked host / ' + name, async ({ page }) => {
    test.skip(!!dist && !fs.existsSync('fixtures/dist/' + dist + '.js'), 'bundle not built');
    await page.context().route('https://www.threads.com/**', async (route) => {
      const p = new URL(route.request().url()).pathname;
      if (p.startsWith('/dist/')) {
        const rs = await route.fetch({ url: BASE + p });
        await route.fulfill({ status: 200, contentType: 'text/javascript; charset=utf-8', body: await rs.text() });
        return;
      }
      const r = await route.fetch({ url: BASE + url });
      await route.fulfill({ status: 200, contentType: 'text/html; charset=utf-8', body: await r.text() });
    });
    await page.goto('https://www.threads.com/');
    await page.waitForSelector(target);
    await page.waitForTimeout(400);
    await page.click(target);
    await page.locator('button#run').click();
    await expect(page.locator('pre#out')).toContainText('verdict', { timeout: 15000 });
    const res = JSON.parse(await page.locator('pre#out').innerText());
    fs.mkdirSync('results', { recursive: true });
    fs.appendFileSync('results/probe.jsonl', JSON.stringify({ fixture: name, verdict: res.verdict, used: res.used, framework: res.element && res.element.framework }) + '\n');
    expect(res.verdict, JSON.stringify(res)).toBe('verified');
    expect(res.used).toBe(rung);
    expect(await page.evaluate(() => window.__sent || 0)).toBe(0);
  });
}

test('probe sources never click, send or phone home', async () => {
  for (const d of ['extension-probe-social', 'extension-probe-chat']) {
    const src = fs.readFileSync(d + '/probe.js', 'utf8');
    for (const bad of ['.click(', 'fetch(', 'XMLHttpRequest', 'sendBeacon', 'KeyboardEvent', 'submit', 'localStorage', 'chrome.storage']) {
      expect(src.includes(bad), d + ' contains ' + bad).toBe(false);
    }
  }
});

test('probe manifests match only their own sites', async () => {
  const social = JSON.parse(fs.readFileSync('extension-probe-social/manifest.json', 'utf8'));
  const chat = JSON.parse(fs.readFileSync('extension-probe-chat/manifest.json', 'utf8'));
  const s = social.content_scripts[0].matches.join(' ');
  const c = chat.content_scripts[0].matches.join(' ');
  expect(s.includes('slack') || s.includes('discord')).toBe(false);
  expect(c.includes('x.com') || c.includes('threads') || c.includes('instagram') || c.includes('weibo') || c.includes('xiaohongshu')).toBe(false);
  expect(social.permissions).toBeUndefined();
  expect(chat.permissions).toBeUndefined();
});
