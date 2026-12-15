---
chunk: chunk-01
project: api
expected_tests: 6
tests: 6
passed: 6
failed: 0
flaky: 0
skipped: 0
duration_ms: 3890
exit_code: 0
results_json: 03-execute/raw/chunk-01/results.json
facts_sha256: 01502f1586559f7a482e8e5a8c093eb274be05e8a1bc9ae621cfeda591af0974
---

# chunk-01 · api

## Results

<!-- facts: written by qa run-chunk; do not edit -->
| Case | Test | Location | Outcome | Duration | Error | Evidence |
|---|---|---|---|---|---|---|
| TC-040 | GET /products/{id} returns 200 with the requested product | tests/specs/api/qademo-2/product-detail.batch-05.spec.ts:27 | passed | 0.7s |  |  |
| TC-041 | GET /products/{id} returns 404 for an unknown id | tests/specs/api/qademo-2/product-detail.batch-05.spec.ts:33 | passed | 0.4s |  |  |
| TC-042 | GET /products/{id} returns 404, not 200 or 5xx, for boundary and malformed ids | tests/specs/api/qademo-2/product-detail.batch-05.spec.ts:40 | passed | 1.0s |  |  |
| TC-043 | GET /products/{id} 200 body has the documented fields with the right types | tests/specs/api/qademo-2/product-detail.batch-05.spec.ts:49 | passed | 0.7s |  |  |
| TC-044 | GET /products/{id} 404 body is a JSON error object with a message string | tests/specs/api/qademo-2/product-detail.batch-05.spec.ts:55 | passed | 0.4s |  |  |
| TC-045 | product detail id is a string equal to the path id, price is a number, and the boolean flags are booleans | tests/specs/api/qademo-2/product-detail.batch-06.spec.ts:5 | passed | 0.7s |  |  |
<!-- /facts -->

## Triage

No failures.
