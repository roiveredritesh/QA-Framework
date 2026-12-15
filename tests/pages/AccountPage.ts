import { type Locator, type Page } from '@playwright/test';

export class AccountPage {
  readonly page: Page;
  readonly title: Locator;
  /** Name of the logged-in user: Toolshop shows it on the user menu button in the navigation bar (seen in the pilot run). */
  readonly userName: Locator;

  constructor(page: Page) {
    this.page = page;
    this.title = page.getByTestId('page-title');
    this.userName = page.getByTestId('nav-menu');
  }

  async open(): Promise<void> {
    await this.page.goto('/account');
  }
}
