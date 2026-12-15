---
area: area-2
area_name: Login, API
acs: [AC1, AC2]
written_by: qa-worker-case-drafter
self_reported_model: claude-haiku-5-5
---
# Login, API

<!-- One row per case. Keep every cell on one line; use "1. ... 2. ..." for steps.
     Type: UI or API. Priority: P1 (must), P2 (should), P3 (nice). AC: one or more AC ids, comma separated.
     At least 2 cases per AC, and at least one of them negative, edge or boundary.
     API cases: state the method + path, the expected status code and what the body/schema must contain.
     Test data: what the test must create or use (never real personal data; credentials by .env name). -->

| ID | Title | Type | Priority | AC | Preconditions | Steps | Expected | Test data |
|---|---|---|---|---|---|---|---|---|
| TC-020 | POST /users/login with valid credentials returns a token | API | P1 | AC1 | API_URL reachable | 1. Send POST API_URL/users/login with JSON body {"email": TEST_USER_EMAIL, "password": TEST_USER_PASSWORD}. 2. Read the status code and the JSON body. | Status 200. Body is a JSON object with an access_token field that is a non-empty string, and a token_type field equal to "bearer". | .env: TEST_USER_EMAIL, TEST_USER_PASSWORD (public demo customer account) |
| TC-021 | Repeated valid login returns a non-empty token each time (edge) | API | P2 | AC1 | API_URL reachable | 1. Send POST API_URL/users/login with TEST_USER_EMAIL and TEST_USER_PASSWORD. 2. Check status and access_token. 3. Repeat step 1 once more. 4. Check status and access_token again. | Both responses have status 200 and a non-empty access_token string. Neither response is an error body. | .env: TEST_USER_EMAIL, TEST_USER_PASSWORD |
| TC-022 | POST /users/login with a wrong password returns 401 without a token | API | P1 | AC2 | API_URL reachable | 1. Send POST API_URL/users/login with JSON body {"email": TEST_USER_EMAIL, "password": "<TEST_USER_PASSWORD with the wrong value 'Wrong-Pass-1234'>"}. 2. Read the status code and the JSON body. | Status 401. Body has no access_token field. Body contains an error message (a non-empty message or error field). | .env: TEST_USER_EMAIL; password is the fixed string Wrong-Pass-1234, not a real credential |
| TC-023 | Login with the valid password altered by one character returns 401 (boundary) | API | P2 | AC2 | API_URL reachable | 1. Take TEST_USER_PASSWORD at runtime and change its last character to a different character. 2. Send POST API_URL/users/login with TEST_USER_EMAIL and the altered password. 3. Read the status code and the JSON body. | Status 401. Body has no access_token field. The response is the same kind of 401 as in TC-022. | .env: TEST_USER_EMAIL, TEST_USER_PASSWORD; the altered value is derived in the test and never written to a file |

## Assumptions

- The login response carries the token in an `access_token` field with `token_type` "bearer". The ticket only says "returns a token"; the field names are taken from the Toolshop API and must be confirmed on the first run.
- The public demo account in TEST_USER_EMAIL / TEST_USER_PASSWORD exists and is valid on the shared demo database. Its password is never written into case text; cases refer to it by .env name only.
- AC3 (GET /users/me and the account page) and all UI cases for AC1 and AC2 are outside this area, which is API-only per the task.
- Test data is read-only (login only), which matches the run constraints (shared public database, no account changes).
