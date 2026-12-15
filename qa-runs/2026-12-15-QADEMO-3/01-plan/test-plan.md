# Test plan: QADEMO-3

- **Scope:** both
- **Environment:** Toolshop demo (`BASE_URL`, `API_URL` from `.env`), chromium for UI
- **Out of scope:** checkout payment, account changes, performance, accessibility audits
- **Source:** `00-intake.md` (acceptance criteria), drafted per area by Haiku case drafters, reviewed in `review.md`

## Assumptions

- Exact wording of the error message and validation text is not known from the ticket; the expected results name the observable behavior (error shown, stays on login page, not logged in) and the generator must confirm the real text during exploration or first run.
- The login page is reached from the header Login link or at its login route on BASE_URL; the email and password fields are found by their labels.
- Wrong-password value is generated per run and never written to a file or log.
- No exploration was done for this area; UI locators are not yet known.
- The login response carries the token in an `access_token` field with `token_type` "bearer". The ticket only says "returns a token"; the field names are taken from the Toolshop API and must be confirmed on the first run.
- The public demo account in TEST_USER_EMAIL / TEST_USER_PASSWORD exists and is valid on the shared demo database. Its password is never written into case text; cases refer to it by .env name only.
- AC3 (GET /users/me and the account page) and all UI cases for AC1 and AC2 are outside this area, which is API-only per the task.
- Test data is read-only (login only), which matches the run constraints (shared public database, no account changes).
- The ticket does not name the account page URL or the exact element that shows the name; the UI steps use the account link reachable from the logged-in home page, and the name check compares the displayed name to the GET /users/me result.
- The token is sent as a Bearer token in the Authorization header and comes from POST /users/login (AC1 flow); the login response field holding the token is read from the response body.
- The name check compares names, not user ids, because the id is not shown in the UI.
- All cases are read-only: no account changes, no deletes, no payment steps (off-limits areas per intake).

## Login, UI

| ID | Title | Type | Priority | AC | Preconditions | Steps | Expected | Test data |
|---|---|---|---|---|---|---|---|---|
| TC-001 | Valid credentials log the user in | UI | P1 | AC1 | User logged out; login page open | 1. Open the login page. 2. Enter TEST_USER_EMAIL in the email field. 3. Enter TEST_USER_PASSWORD in the password field. 4. Click the Login button. | Page leaves the login form; the logged-in state is shown (account/user menu visible, no Login link in the header); no error message is shown | TEST_USER_EMAIL, TEST_USER_PASSWORD from .env |
| TC-002 | Logged-in state survives a page reload | UI | P2 | AC1 | TC-001 steps completed; user logged in | 1. Reload the page. 2. Check the header. | After reload the user is still logged in (account/user menu visible, no Login link); the user is not redirected back to the login form | TEST_USER_EMAIL, TEST_USER_PASSWORD from .env |
| TC-003 | Wrong password shows an error and does not log in | UI | P1 | AC2 | User logged out; login page open | 1. Open the login page. 2. Enter TEST_USER_EMAIL in the email field. 3. Enter a wrong password (a generated value such as "wrong-pass-<random>", never the real password) in the password field. 4. Click the Login button. | An error message is shown on the login form (text stating the email or password is invalid); the URL stays on the login page; the header still shows the Login link and no user menu | TEST_USER_EMAIL from .env; wrong password generated in the test, not stored |
| TC-004 | Empty password is rejected on the login form | UI | P2 | AC2 | User logged out; login page open | 1. Open the login page. 2. Enter TEST_USER_EMAIL in the email field. 3. Leave the password field empty. 4. Click the Login button. | The form is not submitted: a validation message is shown next to the password field or the Login button stays disabled; the URL stays on the login page; no user menu appears in the header | TEST_USER_EMAIL from .env |

## Login, API

| ID | Title | Type | Priority | AC | Preconditions | Steps | Expected | Test data |
|---|---|---|---|---|---|---|---|---|
| TC-020 | POST /users/login with valid credentials returns a token | API | P1 | AC1 | API_URL reachable | 1. Send POST API_URL/users/login with JSON body {"email": TEST_USER_EMAIL, "password": TEST_USER_PASSWORD}. 2. Read the status code and the JSON body. | Status 200. Body is a JSON object with an access_token field that is a non-empty string, and a token_type field equal to "bearer". | .env: TEST_USER_EMAIL, TEST_USER_PASSWORD (public demo customer account) |
| TC-021 | Repeated valid login returns a non-empty token each time (edge) | API | P2 | AC1 | API_URL reachable | 1. Send POST API_URL/users/login with TEST_USER_EMAIL and TEST_USER_PASSWORD. 2. Check status and access_token. 3. Repeat step 1 once more. 4. Check status and access_token again. | Both responses have status 200 and a non-empty access_token string. Neither response is an error body. | .env: TEST_USER_EMAIL, TEST_USER_PASSWORD |
| TC-022 | POST /users/login with a wrong password returns 401 without a token | API | P1 | AC2 | API_URL reachable | 1. Send POST API_URL/users/login with JSON body {"email": TEST_USER_EMAIL, "password": "<TEST_USER_PASSWORD with the wrong value 'Wrong-Pass-1234'>"}. 2. Read the status code and the JSON body. | Status 401. Body has no access_token field. Body contains an error message (a non-empty message or error field). | .env: TEST_USER_EMAIL; password is the fixed string Wrong-Pass-1234, not a real credential |
| TC-023 | Login with the valid password altered by one character returns 401 (boundary) | API | P2 | AC2 | API_URL reachable | 1. Take TEST_USER_PASSWORD at runtime and change its last character to a different character. 2. Send POST API_URL/users/login with TEST_USER_EMAIL and the altered password. 3. Read the status code and the JSON body. | Status 401. Body has no access_token field. The response is the same kind of 401 as in TC-022. | .env: TEST_USER_EMAIL, TEST_USER_PASSWORD; the altered value is derived in the test and never written to a file |

## Account page and current user

| ID | Title | Type | Priority | AC | Preconditions | Steps | Expected | Test data |
|---|---|---|---|---|---|---|---|---|
| TC-040 | Logged-in user sees their own name on the account page | UI | P1 | AC3 | Logged out; BASE_URL open | 1. Open the login page at BASE_URL. 2. Log in with TEST_USER_EMAIL and TEST_USER_PASSWORD. 3. Open the account page. | Account page loads (no error); it shows a non-empty name for the logged-in user; the name matches the first and last name returned by GET /users/me in TC-041 | TEST_USER_EMAIL, TEST_USER_PASSWORD (read only, no account changes) |
| TC-041 | GET /users/me with a valid token returns the logged-in user | API | P1 | AC3 | API_URL reachable | 1. POST API_URL/users/login with TEST_USER_EMAIL and TEST_USER_PASSWORD; take the token from the response. 2. GET API_URL/users/me with header Authorization: Bearer <token>. | Status 200; body is a JSON object with id, first_name, last_name and email; email equals TEST_USER_EMAIL; first_name and last_name are non-empty strings | TEST_USER_EMAIL, TEST_USER_PASSWORD |
| TC-042 | GET /users/me without a token is rejected | API | P1 | AC3 | API_URL reachable | 1. GET API_URL/users/me with no Authorization header. | Status 401; body contains no user fields (no id, email or name) | none |
| TC-043 | Account page is not shown to a logged-out visitor | UI | P2 | AC3 | Logged out (no session); BASE_URL open | 1. Open the account page URL directly at BASE_URL without logging in. | The user is sent to the login page (or shown a login prompt); no user name or account data is shown | none |
