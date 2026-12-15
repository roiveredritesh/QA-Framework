# Intake: QADEMO-1

- **Run:** 2026-12-15-QADEMO-1
- **Source:** file pilot/tickets/QADEMO-1.md (copied to `00-source/QADEMO-1.md`)
- **Scope:** web
- **Tool / orchestration:** claude-code / flat

## Requirement summary

Customers search the Toolshop catalogue, narrow it by category and price order, and add products to the cart. The cart page must show correct per-line and total amounts, and removing lines must update the total or show an empty state.

## Acceptance criteria

- **AC1:** Searching "pliers" shows only products whose name contains "pliers".
- **AC2:** Filtering by category "Hand Tools" and sorting by price low→high orders results correctly.
- **AC3:** From a product page, the user can set a quantity and add it to the cart; the cart badge shows the quantity.
- **AC4:** The cart page shows each line's unit price, quantity and the correct total.
- **AC5:** Removing a line updates the total; an empty cart shows an empty state.

## Environment

- **Base URL:** https://practicesoftwaretesting.com (`BASE_URL`); buggy copy for the seeded-defect run: https://with-bugs.practicesoftwaretesting.com
- **API URL:** https://api.practicesoftwaretesting.com (`API_URL`)
- **Auth / test account:** none needed (guest cart)
- **Browsers:** chromium
- **Test data constraints:** shared public demo database; tests only read, or create their own cart; never real personal data
- **Off-limits areas:** checkout payment, account changes, deleting anything
- **URL exploration approved:** yes, read-only, via `qa snapshot` in CI (Playwright MCP not available in this container)

## Notes and assumptions

- Pilot run of the framework (PLAN.md §11.1). Scope comes from the ticket's Scope field, which Ritesh set when he approved the plan.
- Gates in the pilot are recorded under Ritesh's standing instruction of 2026-12-15 to complete all tasks without waiting.
- Test execution runs in GitHub Actions (QA run in CI workflow) because this cloud container cannot reach Toolshop.
