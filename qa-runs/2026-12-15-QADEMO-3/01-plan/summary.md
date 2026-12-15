# Plan summary

- **Cases:** 12 (lint-cases: 0 errors, 0 warnings)
- **By type:** API 6, UI 6 · **By priority:** P1 7, P2 5
- **Negative / edge / boundary cases:** 7 (by title)
- **Review:** see `review.md`; all areas accepted
- **Exploration:** none in this phase (site not reachable from this container); locators come from `qa snapshot` during generate

## Coverage (from traceability.md)

| AC | Criterion | Test cases | Count |
|---|---|---|---|
| AC | Criterion | Test cases | Count |
| AC1 | Valid credentials log the user in (UI) and `POST /users/login` returns a token (API). | TC-001, TC-002, TC-020, TC-021 | 4 |
| AC2 | Invalid password shows an error (UI) and returns 401 (API). | TC-003, TC-004, TC-022, TC-023 | 4 |
| AC3 | A logged-in user sees their name on the account page; `GET /users/me` with the token returns the same user. | TC-040, TC-041, TC-042, TC-043 | 4 |

## Assumptions and open questions

See the Assumptions section of `test-plan.md`.
