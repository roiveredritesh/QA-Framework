---
batch: batch-04
cases: [TC-060, TC-061, TC-062, TC-063, TC-064]
written_by: qa-worker-test-writer
self_reported_model: claude-haiku-5-5
---
# batch-04

## Files

| File | Created / changed | What |
|---|---|---|
| tests/specs/ui/qademo-1/cart-page-totals-and-removal.batch-04.spec.ts | Created | Five UI tests for TC-060 to TC-064 (cart page totals and removal) |
| tests/pages/CartPage.ts | Changed | Added `lineFor(title)`, `unitPriceFor`, `lineTotalFor`, `quantityFor`, `quantityMaxFor` so the spec can read values per cart line instead of by position |

The spec uses the existing `HomePage`, `ProductPage`, `NavBar` and `CartPage` objects. Helper `addProductToCart` in the spec opens a product from the home page, sets its quantity and adds it to the cart.

## Cases → tests

| Case | Test title | File:line |
|---|---|---|
| TC-060 | cart line shows unit price, quantity 3 and line total = unit price x 3 | tests/specs/ui/qademo-1/cart-page-totals-and-removal.batch-04.spec.ts:26 |
| TC-061 | cart total equals the sum of the two line totals and is shown once | tests/specs/ui/qademo-1/cart-page-totals-and-removal.batch-04.spec.ts:39 |
| TC-062 | quantity boundary: line and cart totals follow quantity 1 and the maximum quantity | tests/specs/ui/qademo-1/cart-page-totals-and-removal.batch-04.spec.ts:58 |
| TC-063 | removing one line removes its amount from the cart total and drops the badge | tests/specs/ui/qademo-1/cart-page-totals-and-removal.batch-04.spec.ts:79 |
| TC-064 | removing the last line shows the empty-cart state with no lines and no stale total | tests/specs/ui/qademo-1/cart-page-totals-and-removal.batch-04.spec.ts:103 |

## Assumptions and open points

- Product X and products A/B are the first and second cards on the home page (`HomePage.openProduct(0)` and `(1)`). Each test checks that A and B have different names, so a line lookup by title is unambiguous.
- Prices are read at run time from the product page and from the cart line; no fixed price or currency format is assumed. Comparisons use `toBeCloseTo(…, 2)`.
- TC-060 and TC-061 locate cart lines by product title (`CartPage.lineFor`), not by row position, so cart ordering does not matter.
- TC-062 uses the quantity input's `max` attribute as the maximum quantity when the field has one, otherwise 99, as the case allows. If the field has no quantity input, `setLineQuantity` fails the test; the case said to keep only the quantity-1 check in that situation, which is not implemented, so an app without an editable quantity field would show as a failure. Values are read with `expect.poll`, so a slow total update is waited for.
- TC-063 expects the cart badge to read 3 before removal (2 + 1) and 1 after removing product A (qty 2). The badge check is taken from the TC-063 Expected column ("the cart badge count drops accordingly"); the exact values follow from the test data.
- TC-064 checks that no lines remain, the empty-cart message (`CartPage.emptyMessage`, text matching "cart is empty") is visible, and that the total is either absent or reads 0. The empty-cart wording is an assumption: if the app uses different text, the test fails and that is a finding to confirm in exploration.
- Each test runs in a fresh browser context, so the guest cart starts empty and no account is used. No shared data is changed.
- No checkout or payment step is used.
- The spec was not executed (app not reachable from this machine).

## Checks I ran

- `npm run typecheck`: pass
- `npx playwright test tests/specs/ui/qademo-1/cart-page-totals-and-removal.batch-04.spec.ts --list`: 5 tests listed
- Spec not executed (app not reachable from this machine).
