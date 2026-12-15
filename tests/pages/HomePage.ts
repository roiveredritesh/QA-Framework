import { expect, type Locator, type Page } from '@playwright/test';

/** Catalogue overview: search, category filters, sorting, product cards. */
export class HomePage {
  readonly page: Page;
  readonly searchBox: Locator;
  readonly searchSubmit: Locator;
  readonly searchReset: Locator;
  readonly searchCaption: Locator;
  readonly sortSelect: Locator;
  readonly productNames: Locator;
  readonly productPrices: Locator;
  readonly noResults: Locator;

  constructor(page: Page) {
    this.page = page;
    this.searchBox = page.getByTestId('search-query');
    this.searchSubmit = page.getByTestId('search-submit');
    this.searchReset = page.getByTestId('search-reset');
    this.searchCaption = page.getByTestId('search-caption');
    this.sortSelect = page.getByTestId('sort');
    this.productNames = page.getByTestId('product-name');
    this.productPrices = page.getByTestId('product-price');
    this.noResults = page.getByTestId('no-results');
  }

  async open(): Promise<void> {
    await this.page.goto('/');
    await expect(this.productNames.first()).toBeVisible();
  }

  async search(term: string): Promise<void> {
    await this.searchBox.fill(term);
    await this.searchSubmit.click();
    await expect(this.searchCaption).toContainText(term);
  }

  /** Tick a category checkbox by its visible label, e.g. "Hand Tools". */
  async filterByCategory(label: string): Promise<void> {
    await this.page.getByRole('checkbox', { name: label, exact: false }).first().check();
  }

  async clearCategory(label: string): Promise<void> {
    await this.page.getByRole('checkbox', { name: label, exact: false }).first().uncheck();
  }

  /** The category checkbox locator, e.g. "Hand Tools" (for state assertions). */
  categoryCheckbox(label: string): Locator {
    return this.page.getByRole('checkbox', { name: label, exact: false }).first();
  }

  /** Sort by option value: 'name,asc' | 'name,desc' | 'price,asc' | 'price,desc'. */
  async sortBy(value: 'name,asc' | 'name,desc' | 'price,asc' | 'price,desc'): Promise<void> {
    await this.sortSelect.selectOption(value);
  }

  async names(): Promise<string[]> {
    return (await this.productNames.allInnerTexts()).map((t) => t.trim());
  }

  /** Prices of the visible cards as numbers ("$14.15" -> 14.15). */
  async prices(): Promise<number[]> {
    return (await this.productPrices.allInnerTexts()).map((t) => Number(t.replace(/[^0-9.]/g, '')));
  }

  async openProduct(index = 0): Promise<void> {
    await this.productNames.nth(index).click();
  }

  async openProductByName(name: string): Promise<void> {
    await this.productNames.filter({ hasText: name }).first().click();
  }
}
