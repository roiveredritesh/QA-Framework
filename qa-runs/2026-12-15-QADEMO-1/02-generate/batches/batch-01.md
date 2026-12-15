---
batch: batch-01
cases: [TC-001, TC-002, TC-003]
written_by: qa-worker-test-writer
self_reported_model: claude-haiku-5-5
---
# batch-01

## Files

| File | Created / changed | What |
|---|---|---|
| `tests/specs/ui/qademo-1/product-search.batch-01.spec.ts` | Created | Three tests for area "Product search": TC-001, TC-002, TC-003 |

No page objects or fixtures were changed; the spec uses the existing `HomePage` (`search`, `searchReset`, `productNames`, `noResults`, `names`).

## Cases → tests

| Case | Test title | File:line |
|---|---|---|
| TC-001 | search for "pliers" shows only products whose name contains "pliers" | tests/specs/ui/qademo-1/product-search.batch-01.spec.ts:5 |
| TC-002 | search for a term with no matching product shows no results | tests/specs/ui/qademo-1/product-search.batch-01.spec.ts:15 |
| TC-003 | search term is case-insensitive: "PLIERS" returns the same products as "pliers" | tests/specs/ui/qademo-1/product-search.batch-01.spec.ts:24 |

## Assumptions and open points

- Search box, submit, reset, caption, product name and no-results locators are taken from `tests/pages/HomePage.ts` (`data-test` ids); they were not checked against the live app, which is not reachable from this machine.
- TC-001 and TC-003 assume the results list is non-empty for "pliers"; they wait for the first product card to be visible before reading names.
- The "no results" check relies on the `no-results` test id from `HomePage`; if the app shows the message with a different element, the locator needs updating.
- TC-003 compares the sorted name lists from "pliers" and "PLIERS" (order-independent), and reads the reset button between the two searches.
- Name matching uses `hasNotText` with a case-insensitive regex, so the check is on the product name only, as the plan specifies.

## Checks I ran

- `npm run typecheck`: pass
- `npx playwright test tests/specs/ui/qademo-1/product-search.batch-01.spec.ts --list`: 3 tests listed (TC-001, TC-002, TC-003)
- Tests were not executed: the app is not reachable from this machine.
