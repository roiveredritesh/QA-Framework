---
batch: batch-02
cases: [TC-020, TC-021, TC-022, TC-023]
written_by: qa-worker-test-writer
self_reported_model: claude-haiku-5-5
---
# batch-02

## Files

| File | Created / changed | What |
|---|---|---|
| tests/specs/api/qademo-3/login-api.batch-02.spec.ts | Created | Four API tests for the Login (API) cases TC-020 to TC-023 |

No page objects or API helpers were added or changed; the existing `testUser()`, `tokenShape`, `UsersApi.login` and `ApiClient.json` were reused.

## Cases → tests

| Case | Test title | File:line |
|---|---|---|
| TC-020 | login with valid credentials returns a bearer token | tests/specs/api/qademo-3/login-api.batch-02.spec.ts:15 |
| TC-021 | repeated valid login returns a non-empty token each time | tests/specs/api/qademo-3/login-api.batch-02.spec.ts:30 |
| TC-022 | login with a wrong password returns 401 without a token | tests/specs/api/qademo-3/login-api.batch-02.spec.ts:45 |
| TC-023 | login with the password altered by one character returns 401 | tests/specs/api/qademo-3/login-api.batch-02.spec.ts:57 |

## Assumptions and open points

- Each test skips with the reason "TEST_USER_EMAIL and TEST_USER_PASSWORD not set" when `testUser()` returns null.
- TC-020 asserts `token_type === 'bearer'` explicitly, because `tokenShape` only marks `token_type` as optional.
- TC-022 and TC-023 check the error body with `json(res, 401)`, which also asserts a JSON content type. The error body must carry a non-empty `message` or `error` string. The case does not name the field, so both are accepted.
- TC-022 uses the fixed string `Wrong-Pass-1234`. TC-023 derives the altered password at runtime by replacing the last character (`x` becomes `y`, anything else becomes `x`). Neither value is written to a file.
- The API is not reachable from this machine, so no test was run. Only the static checks below were done.

## Checks I ran

- `npm run typecheck`: fail. The only error is in another batch's file, `tests/specs/api/qademo-2/product-detail.batch-05.spec.ts(7,3): TS2698 Spread types may only be created from object types`. No error was reported for `login-api.batch-02.spec.ts`. That file was not touched.
- `npx playwright test tests/specs/api/qademo-3/login-api.batch-02.spec.ts --list`: 4 tests listed, matching TC-020, TC-021, TC-022 and TC-023.
