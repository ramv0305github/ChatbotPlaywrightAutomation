const { test: base, createBdd } = require('playwright-bdd');
const { MarketBuddyPage } = require('../pages/MarketBuddyPage');
const { installClaudeStub } = require('./claudeStub');

const test = base.extend({
  app: async ({ page }, use) => {
    await page.addInitScript(installClaudeStub);
    await use(new MarketBuddyPage(page));
  },
});
module.exports = { test, ...createBdd(test) };
