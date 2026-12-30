const { expect } = require('@playwright/test');
const { When, Then } = require('../support/fixtures');

When('I add the stock {string} bought at {string} for {string}', async ({ app }, name, price, term) => {
  await app.addStock(name, price, term);
});
When('I ask hold or sell for {string}', async ({ app }, name) => {
  await app.card(name).getByRole('button', { name: 'Hold or sell?' }).click();
});
When('I tap remove on {string}', async ({ app }, name) => {
  await app.card(name).getByRole('button', { name: /remove/i }).click();
});
Then('{int} stocks are listed', async ({ app }, count) => {
  await expect(app.stockCards).toHaveCount(count);
});
Then('the card for {string} shows {string}', async ({ app }, name, text) => {
  await expect(app.card(name)).toContainText(text);
});
Then('the stock form is empty', async ({ app }) => {
  for (const field of [app.stockName, app.buyPrice, app.horizon]) await expect(field).toHaveValue('');
});
Then('the company name field has focus', async ({ app }) => { await expect(app.stockName).toBeFocused(); });
