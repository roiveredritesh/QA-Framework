# Chunks

Written by `qa chunk`. One `qa-worker-chunk-runner` per chunk; run each with `npm run qa -- run-chunk <id>`.

| Chunk | Project | Tests | Files | Cases |
|---|---|---|---|---|
| chunk-01 | chromium | 10 | tests/specs/ui/qademo-1/add-to-cart-from-product-page.batch-03.spec.ts, tests/specs/ui/qademo-1/cart-page-totals-and-removal.batch-04.spec.ts, tests/specs/ui/qademo-1/cart-page-totals-and-removal.batch-05.spec.ts | TC-040, TC-041, TC-042, TC-043, TC-060, TC-061, TC-062, TC-063, TC-064, TC-065 |
| chunk-02 | chromium | 6 | tests/specs/ui/qademo-1/category-filter-and-price-sort.batch-02.spec.ts, tests/specs/ui/qademo-1/product-search.batch-01.spec.ts | TC-020, TC-021, TC-022, TC-001, TC-002, TC-003 |

Total: 16 test runs in 2 chunks.
