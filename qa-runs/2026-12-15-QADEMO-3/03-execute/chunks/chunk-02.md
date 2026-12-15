---
chunk: chunk-02
project: chromium
expected_tests: 6
tests: 6
passed: 6
failed: 0
flaky: 0
skipped: 0
duration_ms: 32418
exit_code: 0
results_json: 03-execute/raw/chunk-02/results.json
facts_sha256: eb7e8b3c64c8d311acffedb4676a74c72889277759e4ce8bc466a1d77382d7a0
---

# chunk-02 · chromium

## Results

<!-- facts: written by qa run-chunk; do not edit -->
| Case | Test | Location | Outcome | Duration | Error | Evidence |
|---|---|---|---|---|---|---|
| TC-040 | Account page and current user (batch-03) › logged-in user sees their own name on the account page | tests/specs/ui/qademo-3/account-page-and-current-user.batch-03.spec.ts:6 | passed | 8.7s |  |  |
| TC-043 | Account page and current user (batch-03) › account page redirects a logged-out visitor to login | tests/specs/ui/qademo-3/account-page-and-current-user.batch-03.spec.ts:35 | passed | 4.5s |  |  |
| TC-001 | Login (UI) › valid credentials log the user in | tests/specs/ui/qademo-3/login-ui.batch-01.spec.ts:9 | passed | 5.6s |  |  |
| TC-002 | Login (UI) › logged-in state survives a page reload | tests/specs/ui/qademo-3/login-ui.batch-01.spec.ts:27 | passed | 7.2s |  |  |
| TC-003 | Login (UI) › wrong password shows an error and does not log in | tests/specs/ui/qademo-3/login-ui.batch-01.spec.ts:48 | passed | 3.8s |  |  |
| TC-004 | Login (UI) › empty password is rejected on the login form | tests/specs/ui/qademo-3/login-ui.batch-01.spec.ts:69 | passed | 2.6s |  |  |
<!-- /facts -->

## Triage

No failures.
