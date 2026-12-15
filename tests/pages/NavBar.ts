import { type Locator, type Page } from '@playwright/test';

/** Top navigation shared by every Toolshop page. */
export class NavBar {
  readonly page: Page;
  readonly cartLink: Locator;
  readonly cartQuantity: Locator;
  readonly signInLink: Locator;
  readonly userMenu: Locator;

  constructor(page: Page) {
    this.page = page;
    this.cartLink = page.getByTestId('nav-cart');
    this.cartQuantity = page.getByTestId('cart-quantity');
    this.signInLink = page.getByTestId('nav-sign-in');
    this.userMenu = page.getByTestId('nav-menu');
  }

  async openCart(): Promise<void> {
    await this.cartLink.click();
  }
}
