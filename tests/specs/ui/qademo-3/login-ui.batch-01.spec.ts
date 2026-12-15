import { randomUUID } from 'node:crypto';
import { test, expect } from '../../../fixtures/index.ts';
import { LoginPage, NavBar } from '../../../pages/index.ts';
import { testUser } from '../../../api/users.ts';

const SKIP_REASON = 'TEST_USER_EMAIL / TEST_USER_PASSWORD not set';

test.describe('Login (UI)', () => {
  test('valid credentials log the user in', { tag: ['@TC-001', '@P1'] }, async ({ page }) => {
    const user = testUser();
    if (!user) {
      test.skip(true, SKIP_REASON);
      return;
    }
    const login = new LoginPage(page);
    const nav = new NavBar(page);

    await login.open();
    await login.login(user.email, user.password);

    await expect(login.email).toBeHidden();
    await expect(login.error).toBeHidden();
    await expect(nav.userMenu).toBeVisible();
    await expect(nav.signInLink).toBeHidden();
  });

  test('logged-in state survives a page reload', { tag: ['@TC-002', '@P2'] }, async ({ page }) => {
    const user = testUser();
    if (!user) {
      test.skip(true, SKIP_REASON);
      return;
    }
    const login = new LoginPage(page);
    const nav = new NavBar(page);

    await login.open();
    await login.login(user.email, user.password);
    await expect(nav.userMenu).toBeVisible();

    await page.reload();

    await expect(nav.userMenu).toBeVisible();
    await expect(nav.signInLink).toBeHidden();
    await expect(page).not.toHaveURL(/\/auth\/login/);
    await expect(login.email).toBeHidden();
  });

  test('wrong password shows an error and does not log in', { tag: ['@TC-003', '@P1'] }, async ({ page }) => {
    const user = testUser();
    if (!user) {
      test.skip(true, SKIP_REASON);
      return;
    }
    const login = new LoginPage(page);
    const nav = new NavBar(page);
    // Generated per run, never the real password and never written to a file. Kept short so the
    // form's client-side length rule lets it through to the credentials check.
    const wrongPassword = `Wr0ng!${randomUUID().slice(0, 8)}`;

    await login.open();
    await login.login(user.email, wrongPassword);

    await expect(login.error).toBeVisible();
    await expect(page).toHaveURL(/\/auth\/login/);
    await expect(nav.signInLink).toBeVisible();
    await expect(nav.userMenu).toBeHidden();
  });

  test('empty password is rejected on the login form', { tag: ['@TC-004', '@P2'] }, async ({ page }) => {
    const user = testUser();
    if (!user) {
      test.skip(true, SKIP_REASON);
      return;
    }
    const login = new LoginPage(page);
    const nav = new NavBar(page);

    await login.open();
    await login.login(user.email, '');

    // The case allows either a validation message next to the password field or a disabled Login button.
    await expect
      .poll(async () => (await login.passwordError.isVisible()) || (await login.submit.isDisabled()))
      .toBe(true);
    await expect(page).toHaveURL(/\/auth\/login/);
    await expect(nav.userMenu).toBeHidden();
  });
});
