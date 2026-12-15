---
batch: batch-06
cases: [TC-045]
written_by: qa-worker-test-writer
self_reported_model: claude-haiku-5-5
---
# batch-06

## Files

| File | Created / changed | What |
|---|---|---|
| tests/specs/api/qademo-2/product-detail.batch-06.spec.ts | Created | One API test for TC-045 (detail field types) |

## Cases → tests

| Case | Test title | File:line |
|---|---|---|
| TC-045 | product detail id is a string equal to the path id, price is a number, and the boolean flags are booleans | tests/specs/api/qademo-2/product-detail.batch-06.spec.ts:6 |

## Assumptions and open points

- The id is taken from the first product of `GET /products`, as TC-040 step 1 specifies; the test does not use a hard-coded id.
- `expectShape(body, productShape)` is applied as well, which checks the documented field types. The boolean flags are checked explicitly with `typeof` because `productShape` marks `is_rental` and `is_location_offer` as optional, while TC-045 expects them to be present.
- No page objects or API helpers were added; existing `products.list`, `products.byId` and `apiClient.json` were used.
- The API is not reachable from this machine, so the test was not run.

## Checks I ran

- `npm run typecheck`: fail, but the only error is in another batch's file, not this one: `tests/specs/api/qademo-2/product-detail.batch-05.spec.ts(7,3): error TS2698: Spread types may only be created from object types.` No error is reported for batch-06's spec. Not touched, per batch scope.
- `npx playwright test tests/specs/api/qademo-2/product-detail.batch-06.spec.ts --list`: 1 test listed
