import { expect, type Locator, type Page } from '@playwright/test';

/** Product detail page. */
export class ProductPage {
  readonly page: Page;
  readonly name: Locator;
  readonly unitPrice: Locator;
  readonly quantity: Locator;
  readonly increaseQuantity: Locator;
  readonly decreaseQuantity: Locator;
  readonly addToCart: Locator;
  readonly toast: Locator;

  constructor(page: Page) {
    this.page = page;
    this.name = page.getByTestId('product-name');
    this.unitPrice = page.getByTestId('unit-price');
    this.quantity = page.getByTestId('quantity');
    this.increaseQuantity = page.getByTestId('increase-quantity');
    this.decreaseQuantity = page.getByTestId('decrease-quantity');
    this.addToCart = page.getByTestId('add-to-cart');
    this.toast = page.getByRole('alert');
  }

  async waitLoaded(): Promise<void> {
    await expect(this.name).toBeVisible();
    await expect(this.unitPrice).toBeVisible();
  }

  async price(): Promise<number> {
    return Number((await this.unitPrice.innerText()).replace(/[^0-9.]/g, ''));
  }

  async setQuantity(n: number | string): Promise<void> {
    await this.quantity.fill(String(n));
  }

  async add(): Promise<void> {
    await this.addToCart.click();
  }
}
