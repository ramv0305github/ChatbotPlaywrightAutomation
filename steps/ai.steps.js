const { expect } = require('@playwright/test');
const { Given, When, Then } = require('../support/fixtures');

Given('the AI will answer {string}', async ({ app }, text) => { await app.stub({ text }); });
Given('the AI answer is cut short', async ({ app }) => { await app.stub({ truncated: true }); });
Given('the AI will fail with {string}', async ({ app }, errorCode) => { await app.stub({ errorCode }); });
// The app looks for Claude once, at load, so this must be set before a reload.
Given('the AI is unavailable', async ({ app, page }) => {
  await page.addInitScript(() => { window.claude = { use: async () => null }; });
  await app.reload();
});
Given('web search is unavailable', async ({ app }) => { await app.stub({ webSearch: false }); });
Given('the AI response is delayed', async ({ app }) => { await app.stub({ hold: true }); });
Given('the AI will return these sources', async ({ app }, table) => {
  await app.stub({ sources: table.hashes() });
});
When('the delayed response arrives', async ({ app }) => { await app.release(); });

Then('the AI is asked with web search about {string}', async ({ app }, text) => {
  await expect.poll(async () => (await app.calls()).length).toBeGreaterThan(0);
  const last = (await app.calls()).at(-1);
  expect(last.webSearch).toBe(true);
  expect(JSON.stringify(last.input)).toContain(text);
});
Then('the AI is not called', async ({ app }) => { expect(await app.calls()).toHaveLength(0); });
Then('{int} source links are shown', async ({ page }, count) => {
  await expect(page.locator('main a')).toHaveCount(count);
});
Then('no element is created from the answer', async ({ page }) => {
  await expect(page.locator('main img')).toHaveCount(0);
});
