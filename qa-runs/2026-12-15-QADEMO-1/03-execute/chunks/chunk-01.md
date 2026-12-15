---
chunk: chunk-01
project: chromium
expected_tests: 10
tests: 10
passed: 7
failed: 3
flaky: 0
skipped: 0
duration_ms: 73199
exit_code: 1
results_json: 03-execute/raw/chunk-01/results.json
facts_sha256: 75fc548d61aeb00e6cfe34882fd90105f8647a7d19ee34058415f33ac0d2ce88
---

# chunk-01 · chromium

## Results

<!-- facts: written by qa run-chunk; do not edit -->
| Case | Test | Location | Outcome | Duration | Error | Evidence |
|---|---|---|---|---|---|---|
| TC-040 | Add to cart from product page › adding a product with quantity 2 shows a success message and cart badge 2 | tests/specs/ui/qademo-1/add-to-cart-from-product-page.batch-03.spec.ts:15 | passed | 5.6s |  |  |
| TC-041 | Add to cart from product page › quantity defaults to 1 and adding without changing it shows cart badge 1 | tests/specs/ui/qademo-1/add-to-cart-from-product-page.batch-03.spec.ts:27 | passed | 5.5s |  |  |
| TC-042 | Add to cart from product page › quantity 0 or -1 cannot be added and the cart badge never shows 0 or a negative number | tests/specs/ui/qademo-1/add-to-cart-from-product-page.batch-03.spec.ts:37 | passed | 5.2s |  |  |
| TC-043 | Add to cart from product page › adding the same product again accumulates the cart badge quantity to 5 | tests/specs/ui/qademo-1/add-to-cart-from-product-page.batch-03.spec.ts:52 | passed | 6.9s |  |  |
| TC-060 | cart page totals and removal › cart line shows unit price, quantity 3 and line total = unit price x 3 | tests/specs/ui/qademo-1/cart-page-totals-and-removal.batch-04.spec.ts:26 | passed | 6.5s |  |  |
| TC-061 | cart page totals and removal › cart total equals the sum of the two line totals and is shown once | tests/specs/ui/qademo-1/cart-page-totals-and-removal.batch-04.spec.ts:39 | failed | 10.7s | Error: expect(received).toBeCloseTo(expected, precision) Expected: 12.01 Received: 28.3 Expected precision:    2 Expected difference: < 0.005 Received difference:   16.29 | screenshot: 03-execute/raw/chunk-01/test-results/qademo-1-cart-page-totals--b169a-ne-totals-and-is-shown-once-chromium/test-failed-1.png; error-context: 03-execute/raw/chunk-01/test-results/qademo-1-cart-page-totals--b169a-ne-totals-and-is-shown-once-chromium/error-context.md; trace: 03-execute/raw/chunk-01/test-results/qademo-1-cart-page-totals--b169a-ne-totals-and-is-shown-once-chromium/trace.zip |
| TC-062 | cart page totals and removal › quantity boundary: line and cart totals follow quantity 1 and the maximum quantity | tests/specs/ui/qademo-1/cart-page-totals-and-removal.batch-04.spec.ts:58 | passed | 7.8s |  |  |
| TC-063 | cart page totals and removal › removing one line removes its amount from the cart total and drops the badge | tests/specs/ui/qademo-1/cart-page-totals-and-removal.batch-04.spec.ts:79 | failed | 10.3s | Error: expect(received).toBeCloseTo(expected, precision) Expected: 56.6 Received: 40.31 Expected precision:    2 Expected difference: < 0.005 Received difference:   16.29 | screenshot: 03-execute/raw/chunk-01/test-results/qademo-1-cart-page-totals--5a9c1-t-total-and-drops-the-badge-chromium/test-failed-1.png; error-context: 03-execute/raw/chunk-01/test-results/qademo-1-cart-page-totals--5a9c1-t-total-and-drops-the-badge-chromium/error-context.md; trace: 03-execute/raw/chunk-01/test-results/qademo-1-cart-page-totals--5a9c1-t-total-and-drops-the-badge-chromium/trace.zip |
| TC-064 | cart page totals and removal › removing the last line shows the empty-cart state with no lines and no stale total | tests/specs/ui/qademo-1/cart-page-totals-and-removal.batch-04.spec.ts:103 | passed | 7.1s |  |  |
| TC-065 | Cart page totals and removal (batch-05) › empty cart state is shown on an empty cart, and no stale total remains after removing a line and reloading | tests/specs/ui/qademo-1/cart-page-totals-and-removal.batch-05.spec.ts:5 | failed | 7.7s | Error: expect(locator).toBeVisible() failed Locator: getByText(/cart is empty/i) Expected: visible Timeout: 7000ms Error: element(s) not found Call log: | screenshot: 03-execute/raw/chunk-01/test-results/qademo-1-cart-page-totals--a8f35-moving-a-line-and-reloading-chromium/test-failed-1.png; error-context: 03-execute/raw/chunk-01/test-results/qademo-1-cart-page-totals--a8f35-moving-a-line-and-reloading-chromium/error-context.md; trace: 03-execute/raw/chunk-01/test-results/qademo-1-cart-page-totals--a8f35-moving-a-line-and-reloading-chromium/trace.zip |
<!-- /facts -->

## Triage

<!-- chunk-runner: one block per failed or flaky test. category is one of: product-bug | test-defect | environment | flaky.
     Do not change anything above this section. -->

### TC-061 · chromium

- category: test-defect
- evidence: Error `expect(received).toBeCloseTo` Expected 12.01, Received 28.3 (batch-04.spec.ts:52, `lineTotalB` vs `b.unitPrice * 1`). Snapshot in 03-execute/raw/chunk-01/test-results/qademo-1-cart-page-totals--b169a-ne-totals-and-is-shown-once-chromium/error-context.md shows rows "Combination Pliers" line total $28.30 and "Pliers" $12.01, cart total $40.31.
- reasoning: The product-B lookup `CartPage.lineFor("Pliers")` uses `hasText` substring matching with `.first()`, so it returns the "Combination Pliers" row (listed first) and reads $28.30 instead of the "Pliers" row's $12.01; the app's cart total $40.31 is correct. The earlier note about a toast timeout did not match the Results table for this test and is withdrawn.

### TC-063 · chromium

- category: test-defect
- evidence: Error `expect(received).toBeCloseTo` Expected 56.6, Received 40.31 (batch-04.spec.ts:92, `totalBefore` vs `lineTotalA + lineTotalB`). Snapshot in 03-execute/raw/chunk-01/test-results/qademo-1-cart-page-totals--5a9c1-t-total-and-drops-the-badge-chromium/error-context.md shows rows "Combination Pliers" line total $28.30 and "Pliers" $12.01, cart total $40.31.
- reasoning: The app total of $40.31 equals 28.30 + 12.01, which is correct; the test's CartPage.lineFor(title) uses hasText substring matching with .first(), so lineFor("Pliers") matches the "Combination Pliers" row and reads $28.30 twice (56.6), so the test compares against the wrong row, not a product fault (same root cause as TC-061).

### TC-065 · chromium

- category: product-bug
- evidence: Error at spec line 18 `expect(cart.emptyMessage).toBeVisible()` (getByText(/cart is empty/i) not found, 7000ms). Screenshot 03-execute/raw/chunk-01/test-results/qademo-1-cart-page-totals--a8f35-moving-a-line-and-reloading-chromium/test-failed-1.png shows the cart page on a fresh guest session with only the Cart/Sign in/Billing/Payment steps and no empty-cart message or illustration; error-context.md has no such text either.
- reasoning: The case expects the empty-cart state (message or illustration) on first load of an empty cart, and the app displays neither; the page was blank for the full 7s wait, so it is not a slow load. The app does render "cart is empty" after removing the last line (TC-064 passed in this chunk, spec line 103 check), so the gap is limited to first load of an empty guest cart, which is a product defect against TC-065's Expected result.
