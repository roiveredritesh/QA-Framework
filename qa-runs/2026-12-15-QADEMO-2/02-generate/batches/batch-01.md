---
batch: batch-01
cases: [TC-001, TC-002, TC-003, TC-004, TC-005]
written_by: qa-worker-test-writer
self_reported_model: claude-haiku-5-5
---
# batch-01

## Files

| File | Created / changed | What |
|---|---|---|
| tests/specs/api/qademo-2/product-list.batch-01.spec.ts | Created | 5 API tests for the Product list area (TC-001 to TC-005) |

## Cases → tests

| Case | Test title | File:line |
|---|---|---|
| TC-001 | GET /products returns a paginated list with the documented fields | tests/specs/api/qademo-2/product-list.batch-01.spec.ts:28 |
| TC-002 | GET /products with page=2 returns the second page with the same pagination fields | tests/specs/api/qademo-2/product-list.batch-01.spec.ts:41 |
| TC-003 | GET /products with a page beyond the last page returns an empty page, not an error | tests/specs/api/qademo-2/product-list.batch-01.spec.ts:56 |
| TC-004 | GET /products with a non-numeric or negative page is rejected or handled without a server error | tests/specs/api/qademo-2/product-list.batch-01.spec.ts:65 |
| TC-005 | GET /products 200 response has the documented list fields and types | tests/specs/api/qademo-2/product-list.batch-01.spec.ts:85 |

## Assumptions and open points

- TC-002 and TC-003 read the baseline (page 1 `total`, `last_page`) inside the test itself instead of sharing data from TC-001, so the tests stay independent.
- TC-002 assumes page 2 exists and is non-empty (the demo database has more than one page).
- TC-004 accepts 200, 400 or 422 for `page=-1` and `page=abc`, as the case says; the body of a 400/422 is checked against `errorShape` (`message: string`), which is an assumed shape, not read from Swagger.
- TC-005 uses a strict local shape (`from`, `to`, pagination fields as non-null numbers; `description`, `category`, `brand` required) because `productPageShape` in `tests/api/products.ts` marks them optional. The case requires them, so the local shape is stricter than the shared one. Also asserts `data` is non-empty so the item checks are not vacuous.
- Field names (`current_page`, `data`, `from`, `last_page`, `per_page`, `to`, `total`) are taken from the plan and must be confirmed against Swagger, as the plan's assumptions state.
- No shared helper was changed; all tests use the existing `products` fixture and `apiClient.json`.

## Checks I ran

- `npm run typecheck`: pass
- `npx playwright test tests/specs/api/qademo-2/product-list.batch-01.spec.ts --list`: 5 tests listed
- Tests were not run against the API (not reachable from this machine).
