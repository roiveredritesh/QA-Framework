# Intake: QADEMO-3

- **Run:** 2026-12-15-QADEMO-3
- **Source:** file pilot/tickets/QADEMO-3.md (copied to `00-source/QADEMO-3.md`)
- **Scope:** both
- **Tool / orchestration:** claude-code / flat

## Requirement summary

A registered customer logs in through the UI and through `POST /users/login`, gets an error / 401 for a wrong password, and sees their own name on the account page, matching `GET /users/me`.

## Acceptance criteria

- **AC1:** Valid credentials log the user in (UI) and `POST /users/login` returns a token (API).
- **AC2:** Invalid password shows an error (UI) and returns 401 (API).
- **AC3:** A logged-in user sees their name on the account page; `GET /users/me` with the token returns the same user.

## Environment

- **Base URL:** https://practicesoftwaretesting.com (`BASE_URL`); buggy copy for the seeded-defect run: https://with-bugs.practicesoftwaretesting.com
- **API URL:** https://api.practicesoftwaretesting.com (`API_URL`)
- **Auth / test account:** `TEST_USER_EMAIL`, `TEST_USER_PASSWORD`: the public demo customer account shown on the Toolshop login page
- **Browsers:** chromium
- **Test data constraints:** shared public demo database; tests only read, or create their own cart; never real personal data
- **Off-limits areas:** checkout payment, account changes, deleting anything
- **URL exploration approved:** yes, read-only, via `qa snapshot` in CI (Playwright MCP not available in this container)

## Notes and assumptions

- Pilot run of the framework (PLAN.md §11.1). Scope comes from the ticket's Scope field, which Ritesh set when he approved the plan.
- Gates in the pilot are recorded under Ritesh's standing instruction of 2026-12-15 to complete all tasks without waiting.
- Test execution runs in GitHub Actions (QA run in CI workflow) because this cloud container cannot reach Toolshop.
