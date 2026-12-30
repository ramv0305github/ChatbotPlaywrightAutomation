const { expect } = require('@playwright/test');
const { Given, When, Then } = require('../support/fixtures');

Given('I open Market Buddy', async ({ app }) => { await app.open(); });
When('I reload the app', async ({ app }) => { await app.reload(); });
When('I go to the {string} tab', async ({ app }, name) => { await app.tab(name).click(); });
When('I tap {string}', async ({ app }, name) => { await app.button(name).click(); });

Then('the {string} screen is shown', async ({ app }, name) => {
  await expect(app.section(name)).toBeVisible();
  await expect(app.tab(name)).toHaveAttribute('aria-selected', 'true');
  for (const other of ['Today', 'Gold', 'My stocks', 'Ask'].filter((n) => n !== name)) {
    await expect(app.section(other)).toBeHidden();
  }
});
Then('I see {string}', async ({ page }, text) => {
  await expect(page.getByText(text).filter({ visible: true }).first()).toBeVisible();
});
Then('the {string} button is disabled', async ({ app }, name) => {
  await expect(app.button(name)).toBeDisabled();
});
Then('the {string} button is enabled', async ({ app }, name) => {
  await expect(app.button(name)).toBeEnabled();
});
