# Intake: QADEMO-2

- **Run:** 2026-12-15-QADEMO-2
- **Source:** file pilot/tickets/QADEMO-2.md (copied to `00-source/QADEMO-2.md`)
- **Scope:** api
- **Tool / orchestration:** claude-code / flat

## Requirement summary

The public Products REST API lists products with pagination, searches them by a term, and returns a single product by id. Responses follow the Swagger contract.

## Acceptance criteria

- **AC1:** `GET /products` returns a paginated list with the documented fields.
- **AC2:** `GET /products/search?q=<term>` returns only matching products.
- **AC3:** `GET /products/{id}` returns 200 for a valid id and 404 for an unknown id.
- **AC4:** Responses match the schema in the Swagger docs.

## Environment

- **Base URL:** https://practicesoftwaretesting.com (`BASE_URL`); buggy copy for the seeded-defect run: https://with-bugs.practicesoftwaretesting.com
- **API URL:** https://api.practicesoftwaretesting.com (`API_URL`)
- **Auth / test account:** none (public endpoints)
- **Browsers:** n/a (API only)
- **Test data constraints:** shared public demo database; tests only read, or create their own cart; never real personal data
- **Off-limits areas:** checkout payment, account changes, deleting anything
- **URL exploration approved:** yes, read-only, via `qa snapshot` in CI (Playwright MCP not available in this container)

## Notes and assumptions

- Pilot run of the framework (PLAN.md §11.1). Scope comes from the ticket's Scope field, which Ritesh set when he approved the plan.
- Gates in the pilot are recorded under Ritesh's standing instruction of 2026-12-15 to complete all tasks without waiting.
- Test execution runs in GitHub Actions (QA run in CI workflow) because this cloud container cannot reach Toolshop.
