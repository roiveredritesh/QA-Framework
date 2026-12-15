import { test, expect } from '../../../fixtures/index.ts';
import { AccountPage, LoginPage, NavBar } from '../../../pages/index.ts';
import { testUser } from '../../../api/users.ts';

test.describe('Account page and current user (batch-03)', () => {
  test('logged-in user sees their own name on the account page', { tag: ['@TC-040', '@P1'] }, async ({ page, users }) => {
    const creds = testUser();
    test.skip(creds === null, 'TEST_USER_EMAIL / TEST_USER_PASSWORD not set');
    if (creds === null) return;

    // Expected name comes from GET /users/me for the same account (read only).
    const loginRes = await users.login(creds.email, creds.password);
    const { access_token: token } = await users.api.json<{ access_token: string }>(loginRes, 200);
    const meRes = await users.me(token);
    const me = await users.api.json<{ first_name: string; last_name: string }>(meRes, 200);
    expect(me.first_name.trim()).not.toBe('');
    expect(me.last_name.trim()).not.toBe('');

    const loginPage = new LoginPage(page);
    const navBar = new NavBar(page);
    const accountPage = new AccountPage(page);

    await loginPage.open();
    await loginPage.login(creds.email, creds.password);
    await expect(navBar.userMenu).toBeVisible();

    await accountPage.open();
    await expect(accountPage.title).toBeVisible();
    await expect(accountPage.userName).toBeVisible();
    await expect(accountPage.userName).not.toHaveText(/^\s*$/);
    await expect(accountPage.userName).toContainText(me.first_name);
    await expect(accountPage.userName).toContainText(me.last_name);
  });

  test('account page redirects a logged-out visitor to login', { tag: ['@TC-043', '@P2'] }, async ({ page }) => {
    // Fresh browser context: no session, so the visitor is logged out.
    const loginPage = new LoginPage(page);
    const accountPage = new AccountPage(page);

    await accountPage.open();

    await expect(page).toHaveURL(/\/auth\/login/);
    await expect(loginPage.email).toBeVisible();
    await expect(accountPage.userName).toHaveCount(0);
  });
});
