---
batch: batch-02
cases: [TC-020, TC-021, TC-022]
written_by: qa-worker-test-writer
self_reported_model: claude-haiku-5-5
---
# batch-02

## Files

| File | Created / changed | What |
|---|---|---|
| tests/specs/ui/qademo-1/category-filter-and-price-sort.batch-02.spec.ts | created | Three tests for TC-020, TC-021, TC-022 |
| tests/pages/HomePage.ts | changed | Added `categoryCheckbox(label)` locator method, used for checked-state assertions |

## Cases → tests

| Case | Test title | File:line |
|---|---|---|
| TC-020 | filtering by category "Hand Tools" shows only Hand Tools products | category-filter-and-price-sort.batch-02.spec.ts:13 |
| TC-021 | sorting Hand Tools results by price low to high orders them ascending | category-filter-and-price-sort.batch-02.spec.ts:24 |
| TC-022 | price sort order is kept when the Hand Tools filter is cleared | category-filter-and-price-sort.batch-02.spec.ts:42 |

## Assumptions and open points

- The sort option is selected by its value `price,asc` through the existing `HomePage.sortBy` method. The case names the label "Price (Low - High)", which the explore phase has not confirmed; if the value differs, only `PRICE_LOW_HIGH` in the spec needs changing.
- The category checkbox is found by its accessible name "Hand Tools" (`exact: false`), via the existing `filterByCategory` / `clearCategory` methods.
- TC-020 expects "no product from another category is listed". The product cards have no category locator in `HomePage`, so the test checks the filter state (checkbox checked, at least one result) and does not verify each card's category. Adding a category locator to the product card, or checking categories through the API, would close this gap.
- TC-021 checks that every card price matches `$<amount>` (regex) and that the list is non-decreasing. It uses `expect.poll` to wait for the refreshed list, since the list refresh is asynchronous.
- TC-022 waits for the list to grow after clearing the filter, and checks that the sort select still shows `price,asc` and that prices are still non-decreasing. "More products than Hand Tools" is checked as a count comparison against the filtered list.
- All three tests are read-only and create no data.
- Tests have not been run against the app (the app is not reachable from this machine).

## Checks I ran

- `npm run typecheck`: fail. The only error is `tests/specs/api/qademo-2/product-detail.batch-05.spec.ts(7,3): TS2698: Spread types may only be created from object types`, which belongs to another batch's spec. No errors in this batch's files.
- `npx playwright test tests/specs/ui/qademo-1/category-filter-and-price-sort.batch-02.spec.ts --list`: 3 tests listed (TC-020, TC-021, TC-022).
