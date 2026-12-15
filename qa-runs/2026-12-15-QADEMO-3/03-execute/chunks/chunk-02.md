---
chunk: chunk-02
project: chromium
expected_tests: 6
tests: 6
passed: 4
failed: 2
flaky: 0
skipped: 0
duration_ms: 30960
exit_code: 1
results_json: 03-execute/raw/chunk-02/results.json
facts_sha256: 5fbcb5ba81ca8ea91e12dea58cb752527c00ecb48a32d277aeb00b9b157dd850
---

# chunk-02 · chromium

## Results

<!-- facts: written by qa run-chunk; do not edit -->
| Case | Test | Location | Outcome | Duration | Error | Evidence |
|---|---|---|---|---|---|---|
| TC-040 | Account page and current user (batch-03) › logged-in user sees their own name on the account page | tests/specs/ui/qademo-3/account-page-and-current-user.batch-03.spec.ts:6 | failed | 11.7s | Error: expect(locator).toBeVisible() failed Locator: getByTestId('account-name') Expected: visible Timeout: 7000ms Error: element(s) not found Call log: | screenshot: 03-execute/raw/chunk-02/test-results/qademo-3-account-page-and--85ed2-wn-name-on-the-account-page-chromium/test-failed-1.png; error-context: 03-execute/raw/chunk-02/test-results/qademo-3-account-page-and--85ed2-wn-name-on-the-account-page-chromium/error-context.md; trace: 03-execute/raw/chunk-02/test-results/qademo-3-account-page-and--85ed2-wn-name-on-the-account-page-chromium/trace.zip |
| TC-043 | Account page and current user (batch-03) › account page redirects a logged-out visitor to login | tests/specs/ui/qademo-3/account-page-and-current-user.batch-03.spec.ts:35 | passed | 2.4s |  |  |
| TC-001 | Login (UI) › valid credentials log the user in | tests/specs/ui/qademo-3/login-ui.batch-01.spec.ts:9 | passed | 3.3s |  |  |
| TC-002 | Login (UI) › logged-in state survives a page reload | tests/specs/ui/qademo-3/login-ui.batch-01.spec.ts:27 | passed | 4.4s |  |  |
| TC-003 | Login (UI) › wrong password shows an error and does not log in | tests/specs/ui/qademo-3/login-ui.batch-01.spec.ts:48 | failed | 8.0s | Error: expect(locator).toBeVisible() failed Locator: getByTestId('login-error') Expected: visible Timeout: 7000ms Error: element(s) not found Call log: | screenshot: 03-execute/raw/chunk-02/test-results/qademo-3-login-ui.batch-01-fae9d-n-error-and-does-not-log-in-chromium/test-failed-1.png; error-context: 03-execute/raw/chunk-02/test-results/qademo-3-login-ui.batch-01-fae9d-n-error-and-does-not-log-in-chromium/error-context.md; trace: 03-execute/raw/chunk-02/test-results/qademo-3-login-ui.batch-01-fae9d-n-error-and-does-not-log-in-chromium/trace.zip |
| TC-004 | Login (UI) › empty password is rejected on the login form | tests/specs/ui/qademo-3/login-ui.batch-01.spec.ts:68 | passed | 1.2s |  |  |
<!-- /facts -->

## Triage

<!-- chunk-runner: one block per failed or flaky test. category is one of: product-bug | test-defect | environment | flaky.
     Do not change anything above this section. -->

### TC-040 · chromium

- category: test-defect
- evidence: Error: expect(locator).toBeVisible() failed, Locator: getByTestId('account-name'), Expected: visible, Error: element(s) not found. Screenshot: 03-execute/raw/chunk-02/test-results/qademo-3-account-page-and--85ed2-wn-name-on-the-account-page-chromium/test-failed-1.png; error-context: 03-execute/raw/chunk-02/test-results/qademo-3-account-page-and--85ed2-wn-name-on-the-account-page-chromium/error-context.md
- reasoning: Reviewer override (was product-bug). The page snapshot shows the logged-in user's first and last name in the navigation menu on the account page, so the name is shown. AccountPage.userName uses the guessed test id "account-name", which the page does not have; the locator was never explored. The test should read the name from the user menu.

### TC-003 · chromium

- category: test-defect
- evidence: Error: expect(locator).toBeVisible() failed, Locator: getByTestId('login-error'), Expected: visible, Error: element(s) not found. Error-context snapshot shows the password field marked invalid with the message "Password length is invalid" and the form was not submitted to the credentials check. Screenshot: 03-execute/raw/chunk-02/test-results/qademo-3-login-ui.batch-01-fae9d-n-error-and-does-not-log-in-chromium/test-failed-1.png; error-context: 03-execute/raw/chunk-02/test-results/qademo-3-login-ui.batch-01-fae9d-n-error-and-does-not-log-in-chromium/error-context.md
- reasoning: The generated wrong password (a 47-character "wrong-pass-<uuid>" value) fails the app's client-side password length rule, so the app blocks submission and never reaches the invalid-credentials path that shows login-error; the test should generate a wrong password within the app's length limits (as TC-022 does with a short fixed value) while keeping it not equal to the real password.
