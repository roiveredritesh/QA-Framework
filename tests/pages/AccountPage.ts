import { type Locator, type Page } from '@playwright/test';

export class AccountPage {
  readonly page: Page;
  readonly title: Locator;
  /** Name of the logged-in user shown on the account page. Test id not explored yet: confirm on first run. */
  readonly userName: Locator;

  constructor(page: Page) {
    this.page = page;
    this.title = page.getByTestId('page-title');
    this.userName = page.getByTestId('account-name');
  }

  async open(): Promise<void> {
    await this.page.goto('/account');
  }
}
