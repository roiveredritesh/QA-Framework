---
batch: batch-03
cases: [TC-040, TC-041, TC-042, TC-043]
written_by: qa-worker-test-writer
self_reported_model: claude-haiku-5-5
---
# batch-03

## Files

| File | Created / changed | What |
|---|---|---|
| tests/specs/ui/qademo-1/add-to-cart-from-product-page.batch-03.spec.ts | Created | Four UI tests for TC-040 to TC-043 (add to cart from product page) |

No page object was changed or added; the spec uses the existing `HomePage`, `ProductPage` and `NavBar`.

## Cases → tests

| Case | Test title | File:line |
|---|---|---|
| TC-040 | adding a product with quantity 2 shows a success message and cart badge 2 | tests/specs/ui/qademo-1/add-to-cart-from-product-page.batch-03.spec.ts:15 |
| TC-041 | quantity defaults to 1 and adding without changing it shows cart badge 1 | tests/specs/ui/qademo-1/add-to-cart-from-product-page.batch-03.spec.ts:27 |
| TC-042 | quantity 0 or -1 cannot be added and the cart badge never shows 0 or a negative number | tests/specs/ui/qademo-1/add-to-cart-from-product-page.batch-03.spec.ts:37 |
| TC-043 | adding the same product again accumulates the cart badge quantity to 5 | tests/specs/ui/qademo-1/add-to-cart-from-product-page.batch-03.spec.ts:52 |

## Assumptions and open points

- The product under test is the first card on the home page (`HomePage.openProduct(0)`); the case allows any in-stock product. Stock status is not checked.
- The success message is asserted through `ProductPage.toast` (role `alert`). The exact wording is not specified, so only visibility is checked.
- TC-040 and TC-041 read the badge through `NavBar.cartQuantity` (`cart-quantity` test id) and expect the exact text "2" or "1".
- TC-042 accepts either outcome from the Expected column. The assertion is that the badge does not show `0` or a negative number after each attempt. It does not check for a validation message, and it does not check the field value, because the case allows either a validation message or a reset to 1. A passing check on a missing badge is possible, since Playwright treats a missing element as empty text; this is a weak check if the add does nothing at all.
- TC-042 assumes the quantity field accepts `0` and `-1` via `fill` (type number input). If the field blocks these values entirely, the test still checks the badge only.
- TC-043 assumes the cart merges lines for the same product, so the badge total is 5. The test waits for the badge to show 2 before the second add so the two adds do not race.
- Each test runs in a fresh browser context, so the guest cart starts empty. No shared state is changed and no account is used.
- Exact quantity-field minimum/maximum rules and the validation message are to be confirmed in exploration; the exploration folder for this run was empty, so no locators from it were used.

## Checks I ran

- `npm run typecheck`: pass
- `npx playwright test tests/specs/ui/qademo-1/add-to-cart-from-product-page.batch-03.spec.ts --list`: 4 tests listed
- Spec not executed (app not reachable from this machine).
