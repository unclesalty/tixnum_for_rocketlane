import { test as base, chromium, type BrowserContext } from '@playwright/test';
import path from 'path';

export const test = base.extend<{
  context: BrowserContext;
  extensionId: string;
}>({
  // eslint-disable-next-line no-empty-pattern
  context: async ({}, use) => {
    const extensionPath = path.resolve(__dirname, '../../dist');
    const context = await chromium.launchPersistentContext('', {
      headless: false,
      args: [
        `--disable-extensions-except=${extensionPath}`,
        `--load-extension=${extensionPath}`,
        '--no-first-run',
        '--disable-default-apps',
      ],
    });
    await use(context);
    await context.close();
  },
  extensionId: async ({ context }, use) => {
    // No service worker in this extension — get ID from chrome://extensions
    const page = await context.newPage();
    await page.goto('chrome://extensions');
    // Enable developer mode to expose IDs
    await page.evaluate(() => {
      const manager = document.querySelector('extensions-manager');
      if (manager) {
        (manager as any).delegate?.setProfileConfiguration?.({ developerModeEnabled: true });
      }
    });
    // Extract extension ID from the shadow DOM
    const extensionId = await page.evaluate(() => {
      const manager = document.querySelector('extensions-manager');
      if (!manager?.shadowRoot) return '';
      const itemList = manager.shadowRoot.querySelector('extensions-item-list');
      if (!itemList?.shadowRoot) return '';
      const item = itemList.shadowRoot.querySelector('extensions-item');
      if (!item) return '';
      return item.getAttribute('id') || '';
    });
    await page.close();
    await use(extensionId);
  },
});

export const expect = test.expect;
