class MarketBuddyPage {
  constructor(page) {
    this.page = page;
    this.stockCards = page.locator('#list .card');
    this.stockList = page.locator('#list');
    this.chat = page.locator('#chat');
    this.question = page.locator('#q');
    this.city = page.locator('#city');
    this.stockName = page.locator('#sname');
    this.buyPrice = page.locator('#sprice');
    this.horizon = page.locator('#sterm');
  }
  async open() { await this.page.goto('/'); }
  async reload() { await this.page.reload(); }
  tab(name) { return this.page.locator('nav').getByRole('button', { name, exact: true }); }
  button(name) { return this.page.getByRole('button', { name, exact: true }); }
  section(name) {
    const ids = { Today: '#today', Gold: '#gold', 'My stocks': '#stocks', Ask: '#ask' };
    return this.page.locator(ids[name]);
  }
  card(stock) { return this.stockCards.filter({ has: this.page.getByText(stock, { exact: true }) }); }
  async addStock(name, price = '', term = '') {
    await this.stockName.fill(name);
    await this.buyPrice.fill(price);
    await this.horizon.fill(term);
    await this.button('Add stock').click();
  }
  stub(settings) { return this.page.evaluate((s) => Object.assign(window.__stub, s), settings); }
  calls() { return this.page.evaluate(() => window.__stub.calls); }
  release() {
    return this.page.waitForFunction(() => window.__stub.release)
      .then(() => this.page.evaluate(() => window.__stub.release()));
  }
}
module.exports = { MarketBuddyPage };
