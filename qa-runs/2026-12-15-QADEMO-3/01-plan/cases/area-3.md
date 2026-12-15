---
area: area-3
area_name: Account page and current user
acs: [AC3]
written_by: qa-worker-case-drafter
self_reported_model: claude-haiku-5-5
---
# Account page and current user

<!-- One row per case. Keep every cell on one line; use "1. ... 2. ..." for steps.
     Type: UI or API. Priority: P1 (must), P2 (should), P3 (nice). AC: one or more AC ids, comma separated.
     At least 2 cases per AC, and at least one of them negative, edge or boundary.
     API cases: state the method + path, the expected status code and what the body/schema must contain.
     Test data: what the test must create or use (never real personal data; credentials by .env name). -->

| ID | Title | Type | Priority | AC | Preconditions | Steps | Expected | Test data |
|---|---|---|---|---|---|---|---|---|
| TC-040 | Logged-in user sees their own name on the account page | UI | P1 | AC3 | Logged out; BASE_URL open | 1. Open the login page at BASE_URL. 2. Log in with TEST_USER_EMAIL and TEST_USER_PASSWORD. 3. Open the account page. | Account page loads (no error); it shows a non-empty name for the logged-in user; the name matches the first and last name returned by GET /users/me in TC-041 | TEST_USER_EMAIL, TEST_USER_PASSWORD (read only, no account changes) |
| TC-041 | GET /users/me with a valid token returns the logged-in user | API | P1 | AC3 | API_URL reachable | 1. POST API_URL/users/login with TEST_USER_EMAIL and TEST_USER_PASSWORD; take the token from the response. 2. GET API_URL/users/me with header Authorization: Bearer <token>. | Status 200; body is a JSON object with id, first_name, last_name and email; email equals TEST_USER_EMAIL; first_name and last_name are non-empty strings | TEST_USER_EMAIL, TEST_USER_PASSWORD |
| TC-042 | GET /users/me without a token is rejected | API | P1 | AC3 | API_URL reachable | 1. GET API_URL/users/me with no Authorization header. | Status 401; body contains no user fields (no id, email or name) | none |
| TC-043 | Account page is not shown to a logged-out visitor | UI | P2 | AC3 | Logged out (no session); BASE_URL open | 1. Open the account page URL directly at BASE_URL without logging in. | The user is sent to the login page (or shown a login prompt); no user name or account data is shown | none |

## Assumptions

- The ticket does not name the account page URL or the exact element that shows the name; the UI steps use the account link reachable from the logged-in home page, and the name check compares the displayed name to the GET /users/me result.
- The token is sent as a Bearer token in the Authorization header and comes from POST /users/login (AC1 flow); the login response field holding the token is read from the response body.
- The name check compares names, not user ids, because the id is not shown in the UI.
- All cases are read-only: no account changes, no deletes, no payment steps (off-limits areas per intake).
