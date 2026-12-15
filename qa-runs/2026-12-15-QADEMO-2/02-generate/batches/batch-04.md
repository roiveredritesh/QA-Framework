---
batch: batch-04
cases: [TC-025]
written_by: qa-worker-test-writer
self_reported_model: claude-haiku-5-5
---
# batch-04

## Files

| File | Created / changed | What |
|---|---|---|
| tests/specs/api/qademo-2/product-search.batch-04.spec.ts | Created | One API test for TC-025 (empty `q` on product search) |

## Cases → tests

| Case | Test title | File:line |
|---|---|---|
| TC-025 | Search response for an empty q value follows the documented error or result shape | tests/specs/api/qademo-2/product-search.batch-04.spec.ts:6 |

## Assumptions and open points

- The Swagger document is not fetched at runtime (same approach as the other cases). The test accepts status 200, 400 or 422 for `q=`. Any 5xx fails. Any other status fails, so a documented 4xx other than 400/422 would need the list widened.
- A 200 body is checked against `productPageShape`; a 4xx body is checked against `errorShape`. Both checks require a JSON content type.
- The `products.search('')` helper sends `q=` as an empty query value. The API was not reachable, so this has not been confirmed against the live API.
- No page objects or API helpers were added; the existing `ProductsApi.search` was reused.

## Checks I ran

- `npm run typecheck`: pass
- `npx playwright test tests/specs/api/qademo-2/product-search.batch-04.spec.ts --list`: 1 test listed
- Tests were not executed, because the API is not reachable from this machine.
