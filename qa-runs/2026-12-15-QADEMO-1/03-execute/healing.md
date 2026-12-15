# Test fixes after the first run (rework requested by Ritesh, 2026-12-15 06:46 UTC: "Fix test mistakes, rerun first")

Healing is disabled in config, so these were made as a rework after the report gate, not during execute.
No assertion's intent changed.

| Case | Change | File |
|---|---|---|
| TC-061, TC-063 | `CartPage.lineFor` matches the product title exactly, so "Pliers" no longer matches "Combination Pliers". | tests/pages/CartPage.ts |
| TC-022 | Instead of "more cards than before" (pages hold 9), checks that products outside the filtered set appear after clearing. | tests/specs/ui/qademo-1/category-filter-and-price-sort.batch-02.spec.ts |
| TC-003 | Surfaced on the rerun as a race: names were read before the list refreshed. Now waits for the search caption and a settled result list before reading. Passed 3 of 3 repeats locally. | tests/specs/ui/qademo-1/product-search.batch-01.spec.ts |
