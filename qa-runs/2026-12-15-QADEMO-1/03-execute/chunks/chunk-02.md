---
chunk: chunk-02
project: chromium
expected_tests: 6
tests: 6
passed: 6
failed: 0
flaky: 0
skipped: 0
duration_ms: 17643
exit_code: 0
results_json: 03-execute/raw/chunk-02/results.json
facts_sha256: 868e03073f8dbf66230fbd7954d1db0ede7ff5e2344d7658bbb1442bbd309985
---

# chunk-02 · chromium

## Results

<!-- facts: written by qa run-chunk; do not edit -->
| Case | Test | Location | Outcome | Duration | Error | Evidence |
|---|---|---|---|---|---|---|
| TC-020 | Category filter and price sort › filtering by category "Hand Tools" shows only Hand Tools products | tests/specs/ui/qademo-1/category-filter-and-price-sort.batch-02.spec.ts:13 | passed | 2.4s |  |  |
| TC-021 | Category filter and price sort › sorting Hand Tools results by price low to high orders them ascending | tests/specs/ui/qademo-1/category-filter-and-price-sort.batch-02.spec.ts:24 | passed | 2.7s |  |  |
| TC-022 | Category filter and price sort › price sort order is kept when the Hand Tools filter is cleared | tests/specs/ui/qademo-1/category-filter-and-price-sort.batch-02.spec.ts:42 | passed | 4.0s |  |  |
| TC-001 | Product search › search for "pliers" shows only products whose name contains "pliers" | tests/specs/ui/qademo-1/product-search.batch-01.spec.ts:5 | passed | 2.9s |  |  |
| TC-002 | Product search › search for a term with no matching product shows no results | tests/specs/ui/qademo-1/product-search.batch-01.spec.ts:15 | passed | 2.9s |  |  |
| TC-003 | Product search › search term is case-insensitive: "PLIERS" returns the same products as "pliers" | tests/specs/ui/qademo-1/product-search.batch-01.spec.ts:24 | passed | 2.8s |  |  |
<!-- /facts -->

## Triage

No failures.
