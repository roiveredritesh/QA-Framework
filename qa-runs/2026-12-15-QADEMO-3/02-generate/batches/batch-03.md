---
batch: batch-03
cases: [TC-040, TC-043]
written_by: qa-worker-test-writer
self_reported_model: claude-haiku-5-5
---
# batch-03

## Files

| File | Created / changed | What |
|---|---|---|
| tests/specs/ui/qademo-3/account-page-and-current-user.batch-03.spec.ts | Created | Two UI tests for TC-040 and TC-043 |
| tests/pages/AccountPage.ts | Changed | Added `userName` locator (`getByTestId('account-name')`) |

## Cases → tests

| Case | Test title | File:line |
|---|---|---|
| TC-040 | logged-in user sees their own name on the account page | tests/specs/ui/qademo-3/account-page-and-current-user.batch-03.spec.ts:6 |
| TC-043 | account page redirects a logged-out visitor to login | tests/specs/ui/qademo-3/account-page-and-current-user.batch-03.spec.ts:35 |

## Assumptions and open points

- TC-040: the expected name is read at runtime via `users.login` then `users.me(token)` (API fixture), not hard-coded. The test skips with a reason when `testUser()` returns null.
- TC-040: the account name locator `account-name` is a guess; no exploration exists for this area. Confirm the test id (or switch to a role/text locator) on the first run.
- TC-040: the post-login check waits for `nav-menu` (NavBar.userMenu) before opening the account page.
- TC-043: the test expects a redirect to `/auth/login` (the login form `email` field visible). The case allows "or a login prompt"; the test asserts the redirect only, so a different login-prompt behavior would fail and should be reviewed against the app.
- TC-043: "logged out" relies on Playwright's fresh browser context (no stored session).
- Not run: the app is not reachable from this machine.

## Checks I ran

- `npm run typecheck`: fail. The only error is pre-existing in another batch's file, `tests/specs/api/qademo-2/product-detail.batch-05.spec.ts(7,3): TS2698 Spread types may only be created from object types`. No errors in batch-03 files. That file was not touched (outside this batch).
- `npx playwright test tests/specs/ui/qademo-3/account-page-and-current-user.batch-03.spec.ts --list`: 2 tests listed (both cases, chromium).
