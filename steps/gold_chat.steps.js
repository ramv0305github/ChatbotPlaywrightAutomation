const { expect } = require('@playwright/test');
const { When, Then } = require('../support/fixtures');

When('I enter the city {string}', async ({ app }, city) => {
  await app.city.fill(city);
  await app.city.blur();
});
Then('the city field shows {string}', async ({ app }, city) => { await expect(app.city).toHaveValue(city); });
When('I ask the question {string}', async ({ app }, q) => {
  await app.question.fill(q);
  await app.button('Send').click();
});
Then('the chat shows {string}', async ({ app }, text) => { await expect(app.chat).toContainText(text); });
Then('the chat is empty', async ({ app }) => { await expect(app.chat).toBeEmpty(); });
Then('the question box contains {string}', async ({ app }, text) => {
  await expect(app.question).toHaveValue(text);
});
