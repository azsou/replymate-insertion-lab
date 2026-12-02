import { test as base, chromium } from '@playwright/test';
import path from 'node:path';

export const test = base.extend({
  context: async ({}, use) => {
    const ext = path.resolve('extension');
    const ctx = await chromium.launchPersistentContext('', {
      channel: 'chromium',
      args: ['--disable-extensions-except=' + ext, '--load-extension=' + ext],
    });
    await use(ctx);
    await ctx.close();
  },
  page: async ({ context }, use) => {
    const page = await context.newPage();
    await use(page);
  },
});

export { expect } from '@playwright/test';
