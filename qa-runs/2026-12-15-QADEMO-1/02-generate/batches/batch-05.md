---
batch: batch-05
cases: [TC-065]
written_by: qa-worker-test-writer
self_reported_model: claude-haiku-5-5
---
# batch-05

## Files

| File | Created / changed | What |
|---|---|---|
| `tests/specs/ui/qademo-1/cart-page-totals-and-removal.batch-05.spec.ts` | Created | One test for TC-065 (empty cart state, and no stale total after add, remove and reload) |

## Cases → tests

| Case | Test title | File:line |
|---|---|---|
| TC-065 | empty cart state is shown on an empty cart, and no stale total remains after removing a line and reloading | `cart-page-totals-and-removal.batch-05.spec.ts:6` |

## Assumptions and open points

- Product X is the first product card on the home page (`HomePage.openProduct(0)`); its name and unit price are read at run time.
- Each test runs in a fresh Playwright browser context, so the guest cart starts empty.
- The empty-cart message is matched with the existing `CartPage.emptyMessage` locator (`/cart is empty/i`). If the app wording differs, that locator needs updating.
- The case allows the total to be "zero or absent". The test branches on whether the total element exists: if present it must read 0, otherwise it must not be in the DOM. The branch uses a count check, not a web-first assertion, because the case accepts two states.
- The cart quantity badge is expected to read "1" after the add (from TC-040/TC-041 behaviour).
- No page-object methods were added; the existing `CartPage`, `HomePage`, `NavBar` and `ProductPage` cover the steps.
- The app was not reachable from this machine, so the test was not run against it.

## Checks I ran

- `npm run typecheck`: pass
- `npx playwright test tests/specs/ui/qademo-1/cart-page-totals-and-removal.batch-05.spec.ts --list`: 1 test listed
