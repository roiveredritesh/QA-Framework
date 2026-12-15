# Chunks

Written by `qa chunk`. One `qa-worker-chunk-runner` per chunk; run each with `npm run qa -- run-chunk <id>`.

| Chunk | Project | Tests | Files | Cases |
|---|---|---|---|---|
| chunk-01 | api | 6 | tests/specs/api/qademo-2/product-detail.batch-05.spec.ts, tests/specs/api/qademo-2/product-detail.batch-06.spec.ts | TC-040, TC-041, TC-042, TC-043, TC-044, TC-045 |
| chunk-02 | api | 6 | tests/specs/api/qademo-2/product-list.batch-01.spec.ts, tests/specs/api/qademo-2/product-list.batch-02.spec.ts | TC-001, TC-002, TC-003, TC-004, TC-005, TC-006 |
| chunk-03 | api | 6 | tests/specs/api/qademo-2/product-search.batch-03.spec.ts, tests/specs/api/qademo-2/product-search.batch-04.spec.ts | TC-020, TC-021, TC-022, TC-023, TC-024, TC-025 |

Total: 18 test runs in 3 chunks.
