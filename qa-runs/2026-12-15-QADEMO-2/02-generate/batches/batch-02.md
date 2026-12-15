---
batch: batch-02
cases: [TC-006]
written_by: qa-worker-test-writer
self_reported_model: claude-haiku-5-5
---
# batch-02

## Files

| File | Created / changed | What |
|---|---|---|
| tests/specs/api/qademo-2/product-list.batch-02.spec.ts | Created | One API test for TC-006 (GET /products?page=2 matches the list schema) |

## Cases → tests

| Case | Test title | File:line |
|---|---|---|
| TC-006 | GET /products?page=2 items and pagination fields match the list schema | tests/specs/api/qademo-2/product-list.batch-02.spec.ts:5 |

## Assumptions and open points

- Page 2 is assumed to hold items (the case precondition says last_page is 2 or more). The test asserts `data` is non-empty, which is stricter than the case text; if the demo data shrinks to one page, this assertion fails and the case should be revisited.
- The case requires `category` and `brand` to be objects and `description` to be a string. `productPageShape` in `tests/api/products.ts` marks these as optional, so the test checks the required types explicitly with `toMatchObject` instead of relying on the shared shape alone.
- The case asks that `from`, `to`, `last_page`, `per_page`, `current_page` and `total` are numbers. `from` and `to` are optional in the shared shape, so they are checked explicitly too.
- The test does not fetch page 1 to compare field sets; it checks each page-2 item against the required fields listed in TC-005.
- The API is not reachable from this machine, so the test was not executed.

## Checks I ran

- `npm run typecheck`: pass
- `npx playwright test tests/specs/api/qademo-2/product-list.batch-02.spec.ts --list`: 1 test listed
