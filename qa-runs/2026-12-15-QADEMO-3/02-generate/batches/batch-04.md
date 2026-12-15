---
batch: batch-04
cases: [TC-041, TC-042]
written_by: qa-worker-test-writer
self_reported_model: claude-haiku-5-5
---
# batch-04

## Files

| File | Created / changed | What |
|---|---|---|
| tests/specs/api/qademo-3/account-page-and-current-user.batch-04.spec.ts | Created | Two API tests for TC-041 and TC-042 (uses the `users` fixture, `testUser()`, `tokenShape`, `userShape`, `expectShape`) |

## Cases → tests

| Case | Test title | File:line |
|---|---|---|
| TC-041 | GET /users/me with a valid token returns the logged-in user | tests/specs/api/qademo-3/account-page-and-current-user.batch-04.spec.ts:6 |
| TC-042 | GET /users/me without a token is rejected | tests/specs/api/qademo-3/account-page-and-current-user.batch-04.spec.ts:28 |

## Assumptions and open points

- TC-041 logs in through `users.login` and reads `access_token` from the login response (per `tokenShape`); the case text does not name the token field.
- TC-041 skips with the reason "TEST_USER_EMAIL and TEST_USER_PASSWORD not set" when `testUser()` returns null.
- TC-041 checks the `content-type` header of `/users/me` is JSON, and that `first_name` and `last_name` are non-empty after trimming.
- TC-042 does not know the error body shape. It accepts a missing or non-JSON body (treated as an empty object) and asserts that no `id`, `email`, `first_name` or `last_name` keys are present. It does not assert the 401 content type.
- The API was not reachable from this machine, so neither test was run. Only typecheck and `--list` were checked.

## Checks I ran

- `npm run typecheck`: pass (no errors reported)
- `npx playwright test tests/specs/api/qademo-3/account-page-and-current-user.batch-04.spec.ts --list`: 2 tests listed
