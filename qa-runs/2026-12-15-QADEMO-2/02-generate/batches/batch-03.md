---
batch: batch-03
cases: [TC-020, TC-021, TC-022, TC-023, TC-024]
written_by: qa-worker-test-writer
self_reported_model: claude-haiku-5-5
---
# batch-03

## Files

| File | Created / changed | What |
|---|---|---|
| `tests/specs/api/qademo-2/product-search.batch-03.spec.ts` | Created | Five API tests for product search (TC-020 to TC-024), using the `products` fixture, `apiClient.json` and `expectShape` |

No page objects or API helpers were changed; the existing `ProductsApi.search(q)` helper is used as is.

## Cases → tests

| Case | Test title | File:line |
|---|---|---|
| TC-020 | search for hammer returns only products whose name contains hammer | product-search.batch-03.spec.ts:5 |
| TC-021 | search for a term that matches nothing returns an empty data array | product-search.batch-03.spec.ts:13 |
| TC-022 | search term matching is case-insensitive | product-search.batch-03.spec.ts:18 |
| TC-023 | search response body matches the documented search response schema | product-search.batch-03.spec.ts:29 |
| TC-024 | search with special characters returns schema-valid JSON | product-search.batch-03.spec.ts:36 |

## Assumptions and open points

- The Swagger document is not reachable from this machine, so TC-023 checks the response against `productPageShape` from `tests/api/products.ts` (the list shape) instead of the Swagger search schema. Replace it once the Swagger definition is read.
- TC-023 expects `id` to be an integer (per the case's Expected column), but `productShape` in `tests/api/products.ts` declares `id` as a string. The test uses the shared shape (string). This is a mismatch to resolve: either the shared shape or the case is wrong. The test was not changed to an integer check.
- TC-023 also asks for `price` and other fields as in Swagger; only the fields in `productShape` are checked.
- TC-024 sends the raw string `'"<>%`; Playwright encodes it as `q=%27%22%3C%3E%25`. A 200 body is checked against `productPageShape`, a 4xx body against `errorShape`; any 5xx fails.
- TC-021 checks only that `data` is empty (as the case states), not `total`.
- Nothing was run against the live API (not reachable from this machine), so the assertions are unverified against real responses. Possible product behavior differences should be treated as findings, not test edits.

## Checks I ran

- `npm run typecheck`: pass
- `npx playwright test tests/specs/api/qademo-2/product-search.batch-03.spec.ts --list`: 5 tests listed
