import { test as base, chromium, expect } from '@playwright/test';
import path from 'node:path';

const BASE = 'http://127.0.0.1:4173';
const test = base.extend({
  context: async ({}, use) => {
    const ext = path.resolve('extension-probe-social');
    const ctx = await chromium.launchPersistentContext('', {
      channel: 'chromium',
      args: ['--disable-extensions-except=' + ext, '--load-extension=' + ext],
    });
    await use(ctx);
    await ctx.close();
  },
});

test('chat-like editor with only a placeholder signal is verified-placeholder', async ({ page }) => {
  await page.context().route('https://www.threads.com/**', async (route) => {
    const u = new URL(route.request().url());
    const target = u.pathname.startsWith('/dist/') ? BASE + u.pathname : BASE + '/placeholder-only.html';
    const r = await route.fetch({ url: target });
    await route.fulfill({ status: 200, contentType: u.pathname.startsWith('/dist/') ? 'text/javascript' : 'text/html', body: await r.text() });
  });
  await page.goto('https://www.threads.com/');
  await page.waitForSelector('#box');
  await page.click('#box');
  await page.locator('button#run').click();
  await expect(page.locator('pre#out')).toContainText('"verdict"', { timeout: 20000 });
  const res = JSON.parse(await page.locator('pre#out').innerText());
  expect(res.verdict, JSON.stringify(res)).toBe('verified-placeholder');
  expect(res.used, JSON.stringify(res)).toBe('exec-command');
  expect(res.ok).toBe(true);
});
