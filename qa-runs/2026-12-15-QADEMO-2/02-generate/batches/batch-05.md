---
batch: batch-05
cases: [TC-040, TC-041, TC-042, TC-043, TC-044]
written_by: qa-worker-test-writer
self_reported_model: claude-haiku-5-5
---
# batch-05

## Files

| File | Created / changed | What |
|---|---|---|
| tests/specs/api/qademo-2/product-detail.batch-05.spec.ts | created | 5 API tests for product detail (TC-040 to TC-044) |

No page objects or API helpers were changed; the existing `ProductsApi.byId`, `ProductsApi.list`, `ApiClient.json`, `errorShape` and `expectShape` were reused.

## Cases → tests

| Case | Test title | File:line |
|---|---|---|
| TC-040 | GET /products/{id} returns 200 with the requested product | tests/specs/api/qademo-2/product-detail.batch-05.spec.ts:25 |
| TC-041 | GET /products/{id} returns 404 for an unknown id | tests/specs/api/qademo-2/product-detail.batch-05.spec.ts:31 |
| TC-042 | GET /products/{id} returns 404, not 200 or 5xx, for boundary and malformed ids | tests/specs/api/qademo-2/product-detail.batch-05.spec.ts:38 |
| TC-043 | GET /products/{id} 200 body has the documented fields with the right types | tests/specs/api/qademo-2/product-detail.batch-05.spec.ts:47 |
| TC-044 | GET /products/{id} 404 body is a JSON error object with a message string | tests/specs/api/qademo-2/product-detail.batch-05.spec.ts:53 |

## Assumptions and open points

- TC-042 asserts exactly 404 for `0`, `-1` and `abc`, as the case's Expected column says; the ticket gives no status for malformed ids, so this may fail if the API returns 400/422 for them. The assertion was kept on purpose.
- TC-042 checks the 404 bodies only for the absence of a `"price"` field (the case does not define an error body shape for these ids).
- TC-040 and TC-043 take the id from the first item of `GET /products` (page 1); both fail with a clear message if the list is empty.
- TC-043 uses the documented product fields from the case: `id`, `name`, `description`, `price`, `category`, `brand` (required) and the optional booleans `is_rental` / `is_location_offer`. The Swagger document was not fetched at runtime.
- TC-041 and TC-044 use `999999999` as the unknown id, the same value as the case.
- Tests need no credentials (public read). They were not executed because the API is not reachable from this machine.
- `npm run lint` could not run here: `@eslint/js` is not installed in this environment (ERR_MODULE_NOT_FOUND from eslint.config.mjs). Not related to the new spec.

## Checks I ran

- `npm run typecheck`: pass
- `npx playwright test tests/specs/api/qademo-2/product-detail.batch-05.spec.ts --list`: 5 tests listed (one per case, tagged @TC-040 to @TC-044)
