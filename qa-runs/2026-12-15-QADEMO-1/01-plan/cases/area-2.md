---
area: area-2
area_name: Category filter and price sort
acs: [AC2]
written_by: qa-worker-case-drafter
self_reported_model: claude-haiku-5-5
---
# Category filter and price sort

<!-- One row per case. Keep every cell on one line; use "1. ... 2. ..." for steps.
     Type: UI or API. Priority: P1 (must), P2 (should), P3 (nice). AC: one or more AC ids, comma separated.
     At least 2 cases per AC, and at least one of them negative, edge or boundary.
     API cases: state the method + path, the expected status code and what the body/schema must contain.
     Test data: what the test must create or use (never real personal data; credentials by .env name). -->

| ID | Title | Type | Priority | AC | Preconditions | Steps | Expected | Test data |
|---|---|---|---|---|---|---|---|---|
| TC-020 | Filtering by category "Hand Tools" shows only Hand Tools products | UI | P1 | AC2 | Home page open, no filters or search active | 1. Open the category filter list. 2. Tick "Hand Tools". 3. Wait for the results to refresh. | Every result belongs to the Hand Tools category (category shown on the product or the filter state shows only "Hand Tools" selected); at least one result; no product from another category is listed | none (read-only, shared demo catalogue) |
| TC-021 | Sorting Hand Tools results by price low to high orders them ascending | UI | P1 | AC2 | Home page open; category filter "Hand Tools" ticked (TC-020 steps 1-3) | 1. Open the sort dropdown. 2. Select "Price (Low - High)". 3. Read the price of each result card from top to bottom. | Prices are non-decreasing from the first card to the last; the first result has the lowest price in the Hand Tools list; the price shown on each card is a valid currency amount | none (read-only) |
| TC-022 | Price sort order is kept when the Hand Tools filter is cleared | UI | P2 | AC2 | Home page open; "Price (Low - High)" sort selected and "Hand Tools" ticked | 1. Untick "Hand Tools". 2. Wait for the results to refresh. 3. Read the price of each result card from top to bottom. | Full catalogue is shown again (more products than the Hand Tools list); prices are still non-decreasing from first to last card; no Hand Tools filter state remains checked | none (read-only) |

## Assumptions

- The ticket does not name the exact labels of the category filter or the sort option; the cases use "Hand Tools" (from AC2) and "Price (Low - High)" as the sort label. The exact label is to be confirmed during the explore or generate phase.
- "Price low to high" is judged on the price displayed on each result card, in ascending order, with equal prices allowed.
- Pagination is not in the ticket. If results are paged, the check covers the results visible on the first page.
