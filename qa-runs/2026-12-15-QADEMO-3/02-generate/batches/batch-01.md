---
batch: batch-01
cases: [TC-001, TC-002, TC-003, TC-004]
written_by: qa-worker-test-writer
self_reported_model: claude-haiku-5-5
---
# batch-01

## Files

| File | Created / changed | What |
|---|---|---|
| tests/specs/ui/qademo-3/login-ui.batch-01.spec.ts | created | Four UI login tests, one per case (TC-001, TC-002, TC-003, TC-004) |

No page-object changes: the existing LoginPage and NavBar cover every locator used.

## Cases → tests

| Case | Test title | File:line |
|---|---|---|
| TC-001 | valid credentials log the user in | tests/specs/ui/qademo-3/login-ui.batch-01.spec.ts:9 |
| TC-002 | logged-in state survives a page reload | tests/specs/ui/qademo-3/login-ui.batch-01.spec.ts:27 |
| TC-003 | wrong password shows an error and does not log in | tests/specs/ui/qademo-3/login-ui.batch-01.spec.ts:48 |
| TC-004 | empty password is rejected on the login form | tests/specs/ui/qademo-3/login-ui.batch-01.spec.ts:68 |

## Assumptions and open points

- Selectors come from the existing page objects (LoginPage, NavBar): `email`, `password`, `login-submit`, `login-error`, `password-error`, `nav-sign-in`, `nav-menu`. They were not checked against the live app, which is not reachable from this machine.
- Login page route is `/auth/login` (from LoginPage.open()).
- TC-003: the case asks for an error text that states the email or password is invalid. The exact wording is unknown, so the test only asserts that the login error element is visible. Confirm the text on the first run.
- TC-004: the case allows either a validation message on the password field or a disabled Login button. The test asserts one of the two with `expect.poll`, since no web-first assertion expresses "either". The test does not assert the form submission itself beyond the URL staying on the login page and no user menu appearing.
- TC-003 wrong password is `wrong-pass-<randomUUID>`, generated per run and not stored.
- Tests skip with the reason "TEST_USER_EMAIL / TEST_USER_PASSWORD not set" when `testUser()` returns null. TC-004 and TC-003 need only the email, but use the same guard for consistency.
- Login is read-only (no account changes), so no cleanup is needed.
- Tests were not run: the app is not reachable from this machine, so runtime behaviour is unverified.

## Checks I ran

- `npm run typecheck`: pass
- `npx playwright test tests/specs/ui/qademo-3/login-ui.batch-01.spec.ts --list`: 4 tests listed (one per case, chromium project)
