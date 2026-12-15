---
chunk: chunk-01
project: chromium
expected_tests: 10
tests: 10
passed: 9
failed: 1
flaky: 0
skipped: 0
duration_ms: 88974
exit_code: 1
results_json: 03-execute/raw/chunk-01/results.json
facts_sha256: 2e20a207ea9f023855379c088c566cf676c09c503dfa59e9db57e743fda15486
---

# chunk-01 · chromium

## Results

<!-- facts: written by qa run-chunk; do not edit -->
| Case | Test | Location | Outcome | Duration | Error | Evidence |
|---|---|---|---|---|---|---|
| TC-040 | Add to cart from product page › adding a product with quantity 2 shows a success message and cart badge 2 | tests/specs/ui/qademo-1/add-to-cart-from-product-page.batch-03.spec.ts:15 | passed | 8.8s |  |  |
| TC-041 | Add to cart from product page › quantity defaults to 1 and adding without changing it shows cart badge 1 | tests/specs/ui/qademo-1/add-to-cart-from-product-page.batch-03.spec.ts:27 | passed | 8.3s |  |  |
| TC-042 | Add to cart from product page › quantity 0 or -1 cannot be added and the cart badge never shows 0 or a negative number | tests/specs/ui/qademo-1/add-to-cart-from-product-page.batch-03.spec.ts:37 | passed | 7.7s |  |  |
| TC-043 | Add to cart from product page › adding the same product again accumulates the cart badge quantity to 5 | tests/specs/ui/qademo-1/add-to-cart-from-product-page.batch-03.spec.ts:52 | passed | 9.5s |  |  |
| TC-060 | cart page totals and removal › cart line shows unit price, quantity 3 and line total = unit price x 3 | tests/specs/ui/qademo-1/cart-page-totals-and-removal.batch-04.spec.ts:26 | passed | 8.1s |  |  |
| TC-061 | cart page totals and removal › cart total equals the sum of the two line totals and is shown once | tests/specs/ui/qademo-1/cart-page-totals-and-removal.batch-04.spec.ts:39 | passed | 11.9s |  |  |
| TC-062 | cart page totals and removal › quantity boundary: line and cart totals follow quantity 1 and the maximum quantity | tests/specs/ui/qademo-1/cart-page-totals-and-removal.batch-04.spec.ts:58 | passed | 8.5s |  |  |
| TC-063 | cart page totals and removal › removing one line removes its amount from the cart total and drops the badge | tests/specs/ui/qademo-1/cart-page-totals-and-removal.batch-04.spec.ts:79 | passed | 11.1s |  |  |
| TC-064 | cart page totals and removal › removing the last line shows the empty-cart state with no lines and no stale total | tests/specs/ui/qademo-1/cart-page-totals-and-removal.batch-04.spec.ts:103 | passed | 7.3s |  |  |
| TC-065 | Cart page totals and removal (batch-05) › empty cart state is shown on an empty cart, and no stale total remains after removing a line and reloading | tests/specs/ui/qademo-1/cart-page-totals-and-removal.batch-05.spec.ts:5 | failed | 7.8s | Error: expect(locator).toBeVisible() failed Locator: getByText(/cart is empty/i) Expected: visible Timeout: 7000ms Error: element(s) not found Call log: | screenshot: 03-execute/raw/chunk-01/test-results/qademo-1-cart-page-totals--a8f35-moving-a-line-and-reloading-chromium/test-failed-1.png; error-context: 03-execute/raw/chunk-01/test-results/qademo-1-cart-page-totals--a8f35-moving-a-line-and-reloading-chromium/error-context.md; trace: 03-execute/raw/chunk-01/test-results/qademo-1-cart-page-totals--a8f35-moving-a-line-and-reloading-chromium/trace.zip |
<!-- /facts -->

## Triage

<!-- chunk-runner: one block per failed or flaky test. category is one of: product-bug | test-defect | environment | flaky.
     Do not change anything above this section. -->

### TC-065 · chromium

- category: product-bug
- evidence: Error at spec line 18 `expect(cart.emptyMessage).toBeVisible()` (getByText(/cart is empty/i) not found, 7000ms). Screenshot 03-execute/raw/chunk-01/test-results/qademo-1-cart-page-totals--a8f35-moving-a-line-and-reloading-chromium/test-failed-1.png shows the cart page on a fresh guest session with only the Cart/Sign in/Billing/Payment steps and no empty-cart message or illustration; error-context.md has no such text either.
- reasoning: The case expects the empty-cart state (message or illustration) on first load of an empty cart, and the app displays neither; the page was blank for the full 7s wait, so it is not a slow load. The app does render "cart is empty" after removing the last line (TC-064 passed in this chunk, spec line 103 check), so the gap is limited to first load of an empty guest cart, which is a product defect against TC-065's Expected result.
