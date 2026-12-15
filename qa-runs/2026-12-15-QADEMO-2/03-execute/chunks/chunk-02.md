---
chunk: chunk-02
project: api
expected_tests: 6
tests: 6
passed: 6
failed: 0
flaky: 0
skipped: 0
duration_ms: 3702
exit_code: 0
results_json: 03-execute/raw/chunk-02/results.json
facts_sha256: f838c39f3a58677a5b9b211c9aef214d212c83ce5d5074db7c22a0b4e93bf54e
---

# chunk-02 · api

## Results

<!-- facts: written by qa run-chunk; do not edit -->
| Case | Test | Location | Outcome | Duration | Error | Evidence |
|---|---|---|---|---|---|---|
| TC-001 | GET /products list › GET /products returns a paginated list with the documented fields | tests/specs/api/qademo-2/product-list.batch-01.spec.ts:27 | passed | 0.5s |  |  |
| TC-002 | GET /products list › GET /products with page=2 returns the second page with the same pagination fields | tests/specs/api/qademo-2/product-list.batch-01.spec.ts:40 | passed | 1.1s |  |  |
| TC-003 | GET /products list › GET /products with a page beyond the last page returns an empty page, not an error | tests/specs/api/qademo-2/product-list.batch-01.spec.ts:55 | passed | 0.7s |  |  |
| TC-004 | GET /products list › GET /products with a non-numeric or negative page is rejected or handled without a server error | tests/specs/api/qademo-2/product-list.batch-01.spec.ts:64 | passed | 0.7s |  |  |
| TC-005 | GET /products list › GET /products 200 response has the documented list fields and types | tests/specs/api/qademo-2/product-list.batch-01.spec.ts:84 | passed | 0.4s |  |  |
| TC-006 | GET /products?page=2 items and pagination fields match the list schema | tests/specs/api/qademo-2/product-list.batch-02.spec.ts:5 | passed | 0.3s |  |  |
<!-- /facts -->

## Triage

No failures.
