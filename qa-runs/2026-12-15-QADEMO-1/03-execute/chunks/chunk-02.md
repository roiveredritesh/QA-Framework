---
chunk: chunk-02
project: chromium
expected_tests: 6
tests: 6
passed: 5
failed: 1
flaky: 0
skipped: 0
duration_ms: 25799
exit_code: 1
results_json: 03-execute/raw/chunk-02/results.json
facts_sha256: 14da83875e3dcc48a17af5f07f1e90bea89ce3ced246c33fc6d60013268d4ec4
---

# chunk-02 · chromium

## Results

<!-- facts: written by qa run-chunk; do not edit -->
| Case | Test | Location | Outcome | Duration | Error | Evidence |
|---|---|---|---|---|---|---|
| TC-020 | Category filter and price sort › filtering by category "Hand Tools" shows only Hand Tools products | tests/specs/ui/qademo-1/category-filter-and-price-sort.batch-02.spec.ts:13 | passed | 3.2s |  |  |
| TC-021 | Category filter and price sort › sorting Hand Tools results by price low to high orders them ascending | tests/specs/ui/qademo-1/category-filter-and-price-sort.batch-02.spec.ts:24 | passed | 3.8s |  |  |
| TC-022 | Category filter and price sort › price sort order is kept when the Hand Tools filter is cleared | tests/specs/ui/qademo-1/category-filter-and-price-sort.batch-02.spec.ts:42 | failed | 9.7s | Error: expect(received).toBeGreaterThan(expected) Expected: > 9 Received:   9 Call Log: - Timeout 7000ms exceeded while waiting on the predicate | screenshot: 03-execute/raw/chunk-02/test-results/qademo-1-category-filter-a-edba9-and-Tools-filter-is-cleared-chromium/test-failed-1.png; error-context: 03-execute/raw/chunk-02/test-results/qademo-1-category-filter-a-edba9-and-Tools-filter-is-cleared-chromium/error-context.md; trace: 03-execute/raw/chunk-02/test-results/qademo-1-category-filter-a-edba9-and-Tools-filter-is-cleared-chromium/trace.zip |
| TC-001 | Product search › search for "pliers" shows only products whose name contains "pliers" | tests/specs/ui/qademo-1/product-search.batch-01.spec.ts:5 | passed | 2.9s |  |  |
| TC-002 | Product search › search for a term with no matching product shows no results | tests/specs/ui/qademo-1/product-search.batch-01.spec.ts:15 | passed | 3.0s |  |  |
| TC-003 | Product search › search term is case-insensitive: "PLIERS" returns the same products as "pliers" | tests/specs/ui/qademo-1/product-search.batch-01.spec.ts:24 | passed | 3.2s |  |  |
<!-- /facts -->

## Triage

<!-- chunk-runner: one block per failed or flaky test. category is one of: product-bug | test-defect | environment | flaky.
     Do not change anything above this section. -->

### TC-022 · chromium

- category: test-defect
- evidence: Error: expect(received).toBeGreaterThan(expected), Expected: > 9, Received: 9 (Timeout 7000ms exceeded while waiting on the predicate); screenshot: 03-execute/raw/chunk-02/test-results/qademo-1-category-filter-a-edba9-and-Tools-filter-is-cleared-chromium/test-failed-1.png; error-context: 03-execute/raw/chunk-02/test-results/qademo-1-category-filter-a-edba9-and-Tools-filter-is-cleared-chromium/error-context.md; trace: 03-execute/raw/chunk-02/test-results/qademo-1-category-filter-a-edba9-and-Tools-filter-is-cleared-chromium/trace.zip
- reasoning: Reviewer override (was product-bug). The page snapshot after unticking Hand Tools lists Washers, Flat-Head Wood Screws, M4 Nuts and other Fasteners, so the filter did clear and the full catalogue is shown sorted by price. The catalogue is paginated at 9 cards per page (GET /products returns per_page 9), so the test's "more cards than before" check can never pass when the filtered list also fills a page. The assertion needs another signal, such as products from other categories appearing.
