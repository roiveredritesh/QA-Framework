---
area: area-1
area_name: Login, UI
acs: [AC1, AC2]
written_by: qa-worker-case-drafter
self_reported_model: claude-haiku-5-5
---
# Login, UI

<!-- One row per case. Keep every cell on one line; use "1. ... 2. ..." for steps.
     Type: UI or API. Priority: P1 (must), P2 (should), P3 (nice). AC: one or more AC ids, comma separated.
     At least 2 cases per AC, and at least one of them negative, edge or boundary.
     API cases: state the method + path, the expected status code and what the body/schema must contain.
     Test data: what the test must create or use (never real personal data; credentials by .env name). -->

| ID | Title | Type | Priority | AC | Preconditions | Steps | Expected | Test data |
|---|---|---|---|---|---|---|---|---|
| TC-001 | Valid credentials log the user in | UI | P1 | AC1 | User logged out; login page open | 1. Open the login page. 2. Enter TEST_USER_EMAIL in the email field. 3. Enter TEST_USER_PASSWORD in the password field. 4. Click the Login button. | Page leaves the login form; the logged-in state is shown (account/user menu visible, no Login link in the header); no error message is shown | TEST_USER_EMAIL, TEST_USER_PASSWORD from .env |
| TC-002 | Logged-in state survives a page reload | UI | P2 | AC1 | TC-001 steps completed; user logged in | 1. Reload the page. 2. Check the header. | After reload the user is still logged in (account/user menu visible, no Login link); the user is not redirected back to the login form | TEST_USER_EMAIL, TEST_USER_PASSWORD from .env |
| TC-003 | Wrong password shows an error and does not log in | UI | P1 | AC2 | User logged out; login page open | 1. Open the login page. 2. Enter TEST_USER_EMAIL in the email field. 3. Enter a wrong password (a generated value such as "wrong-pass-<random>", never the real password) in the password field. 4. Click the Login button. | An error message is shown on the login form (text stating the email or password is invalid); the URL stays on the login page; the header still shows the Login link and no user menu | TEST_USER_EMAIL from .env; wrong password generated in the test, not stored |
| TC-004 | Empty password is rejected on the login form | UI | P2 | AC2 | User logged out; login page open | 1. Open the login page. 2. Enter TEST_USER_EMAIL in the email field. 3. Leave the password field empty. 4. Click the Login button. | The form is not submitted: a validation message is shown next to the password field or the Login button stays disabled; the URL stays on the login page; no user menu appears in the header | TEST_USER_EMAIL from .env |

## Assumptions
- Exact wording of the error message and validation text is not known from the ticket; the expected results name the observable behavior (error shown, stays on login page, not logged in) and the generator must confirm the real text during exploration or first run.
- The login page is reached from the header Login link or at its login route on BASE_URL; the email and password fields are found by their labels.
- Wrong-password value is generated per run and never written to a file or log.
- No exploration was done for this area; UI locators are not yet known.
