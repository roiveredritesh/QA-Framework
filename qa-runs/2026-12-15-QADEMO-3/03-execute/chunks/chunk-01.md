---
chunk: chunk-01
project: api
expected_tests: 6
tests: 6
passed: 6
failed: 0
flaky: 0
skipped: 0
duration_ms: 3372
exit_code: 0
results_json: 03-execute/raw/chunk-01/results.json
facts_sha256: f722f06afe315e0493c0999cec12155f6f05eb9ff9567d28ae39eeb5c4ac531b
---

# chunk-01 · api

## Results

<!-- facts: written by qa run-chunk; do not edit -->
| Case | Test | Location | Outcome | Duration | Error | Evidence |
|---|---|---|---|---|---|---|
| TC-041 | Account page and current user (API) › GET /users/me with a valid token returns the logged-in user | tests/specs/api/qademo-3/account-page-and-current-user.batch-04.spec.ts:6 | passed | 0.8s |  |  |
| TC-042 | Account page and current user (API) › GET /users/me without a token is rejected | tests/specs/api/qademo-3/account-page-and-current-user.batch-04.spec.ts:28 | passed | 0.5s |  |  |
| TC-020 | login with valid credentials returns a bearer token | tests/specs/api/qademo-3/login-api.batch-02.spec.ts:15 | passed | 0.4s |  |  |
| TC-021 | repeated valid login returns a non-empty token each time | tests/specs/api/qademo-3/login-api.batch-02.spec.ts:30 | passed | 0.8s |  |  |
| TC-022 | login with a wrong password returns 401 without a token | tests/specs/api/qademo-3/login-api.batch-02.spec.ts:45 | passed | 0.4s |  |  |
| TC-023 | login with the password altered by one character returns 401 | tests/specs/api/qademo-3/login-api.batch-02.spec.ts:57 | passed | 0.4s |  |  |
<!-- /facts -->

## Triage

No failures.
