import { expect, type Locator, type Page } from '@playwright/test';

/** Shopping cart (first step of /checkout). */
export class CartPage {
  readonly page: Page;
  readonly lines: Locator;
  readonly lineTitles: Locator;
  readonly lineQuantities: Locator;
  readonly linePrices: Locator;
  readonly lineTotals: Locator;
  readonly total: Locator;
  readonly emptyMessage: Locator;

  constructor(page: Page) {
    this.page = page;
    this.lines = page.locator('tbody tr').filter({ has: page.getByTestId('product-title') });
    this.lineTitles = page.getByTestId('product-title');
    this.lineQuantities = page.getByTestId('product-quantity');
    this.linePrices = page.getByTestId('product-price');
    this.lineTotals = page.getByTestId('line-price');
    this.total = page.getByTestId('cart-total');
    this.emptyMessage = page.getByText(/cart is empty/i);
  }

  async open(): Promise<void> {
    await this.page.goto('/checkout');
  }

  static money(text: string): number {
    return Number(text.replace(/[^0-9.]/g, ''));
  }

  async totalAmount(): Promise<number> {
    await expect(this.total).toBeVisible();
    return CartPage.money(await this.total.innerText());
  }

  async lineTotalAmounts(): Promise<number[]> {
    return (await this.lineTotals.allInnerTexts()).map(CartPage.money);
  }

  /** Remove a line by its product title (the delete button in that row). */
  async removeLine(title: string): Promise<void> {
    const row = this.lines.filter({ hasText: title }).first();
    await row.locator('a.btn-danger, button.btn-danger, [data-test="remove"]').first().click();
    await expect(this.lines.filter({ hasText: title })).toHaveCount(0);
  }

  /** The table row of one cart line, found by its product title. */
  /** The cart row whose product title is exactly `title` (so "Pliers" does not match "Combination Pliers"). */
  lineFor(title: string): Locator {
    const exact = new RegExp(`^\\s*${title.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\s*$`);
    return this.lines.filter({ has: this.page.getByTestId('product-title').filter({ hasText: exact }) });
  }

  async unitPriceFor(title: string): Promise<number> {
    const cell = this.lineFor(title).getByTestId('product-price');
    await expect(cell).toBeVisible();
    return CartPage.money(await cell.innerText());
  }

  async lineTotalFor(title: string): Promise<number> {
    const cell = this.lineFor(title).getByTestId('line-price');
    await expect(cell).toBeVisible();
    return CartPage.money(await cell.innerText());
  }

  async quantityFor(title: string): Promise<number> {
    const input = this.lineFor(title).getByTestId('product-quantity');
    await expect(input).toBeVisible();
    return Number(await input.inputValue());
  }

  /** The `max` attribute of the line's quantity input, or null when the field has none. */
  async quantityMaxFor(title: string): Promise<number | null> {
    const attr = await this.lineFor(title).getByTestId('product-quantity').getAttribute('max');
    return attr === null ? null : Number(attr);
  }

  async setLineQuantity(title: string, n: number): Promise<void> {
    const input = this.lines.filter({ hasText: title }).first().getByTestId('product-quantity');
    await input.fill(String(n));
    await input.press('Tab');
  }
}
