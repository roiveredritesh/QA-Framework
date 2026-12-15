---
chunk: chunk-03
project: api
expected_tests: 6
tests: 6
passed: 6
failed: 0
flaky: 0
skipped: 0
duration_ms: 2693
exit_code: 0
results_json: 03-execute/raw/chunk-03/results.json
facts_sha256: e95dad9cd1a9299238881d587f66e0f51fa70c793df086161dbcabe3529ed1e7
---

# chunk-03 · api

## Results

<!-- facts: written by qa run-chunk; do not edit -->
| Case | Test | Location | Outcome | Duration | Error | Evidence |
|---|---|---|---|---|---|---|
| TC-020 | search for hammer returns only products whose name contains hammer | tests/specs/api/qademo-2/product-search.batch-03.spec.ts:5 | passed | 0.4s |  |  |
| TC-021 | search for a term that matches nothing returns an empty data array | tests/specs/api/qademo-2/product-search.batch-03.spec.ts:13 | passed | 0.5s |  |  |
| TC-022 | search term matching is case-insensitive | tests/specs/api/qademo-2/product-search.batch-03.spec.ts:18 | passed | 0.7s |  |  |
| TC-023 | search response body matches the documented search response schema | tests/specs/api/qademo-2/product-search.batch-03.spec.ts:29 | passed | 0.4s |  |  |
| TC-024 | search with special characters returns schema-valid JSON | tests/specs/api/qademo-2/product-search.batch-03.spec.ts:36 | passed | 0.4s |  |  |
| TC-025 | Product search: empty q value › Search response for an empty q value follows the documented error or result shape | tests/specs/api/qademo-2/product-search.batch-04.spec.ts:6 | passed | 0.3s |  |  |
<!-- /facts -->

## Triage

No failures.
