# Traceability: acceptance criteria → test cases

Written by `qa lint-cases --write`. Do not edit by hand.

| AC | Criterion | Test cases | Count |
|---|---|---|---|
| AC1 | Valid credentials log the user in (UI) and `POST /users/login` returns a token (API). | TC-001, TC-002, TC-020, TC-021 | 4 |
| AC2 | Invalid password shows an error (UI) and returns 401 (API). | TC-003, TC-004, TC-022, TC-023 | 4 |
| AC3 | A logged-in user sees their name on the account page; `GET /users/me` with the token returns the same user. | TC-040, TC-041, TC-042, TC-043 | 4 |

Total: 12 test cases for 3 acceptance criteria.
