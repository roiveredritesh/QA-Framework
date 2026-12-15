---
area: area-3
area_name: Add to cart from product page
acs: [AC3]
written_by: qa-worker-case-drafter
self_reported_model: claude-haiku-5-5
---
# Add to cart from product page

<!-- One row per case. Keep every cell on one line; use "1. ... 2. ..." for steps.
     Type: UI or API. Priority: P1 (must), P2 (should), P3 (nice). AC: one or more AC ids, comma separated.
     At least 2 cases per AC, and at least one of them negative, edge or boundary.
     API cases: state the method + path, the expected status code and what the body/schema must contain.
     Test data: what the test must create or use (never real personal data; credentials by .env name). -->

| ID | Title | Type | Priority | AC | Preconditions | Steps | Expected | Test data |
|---|---|---|---|---|---|---|---|---|
| TC-040 | Add a product with quantity 2 to the cart and the badge shows 2 | UI | P1 | AC3 | Guest cart empty; product page open for any in-stock product | 1. Set the quantity field to 2. 2. Click "Add to cart". | A success message appears; the cart badge in the header shows "2"; the quantity field on the product page still reads 2 | Public demo catalogue product, in stock; no account |
| TC-041 | Default quantity is 1 and adding without changing it shows badge 1 | UI | P2 | AC3 | Guest cart empty; product page open for any in-stock product | 1. Read the quantity field without changing it. 2. Click "Add to cart". | Quantity field defaults to 1; after adding, the cart badge shows "1" | Public demo catalogue product, in stock; no account |
| TC-042 | Quantity below 1 (0 or negative) cannot be added | UI | P1 | AC3 | Guest cart empty; product page open for any in-stock product | 1. Set the quantity field to 0. 2. Click "Add to cart". 3. Clear the field and type -1. 4. Click "Add to cart". | Each attempt is blocked (field shows a validation message or is reset to 1 and not added as 0 or -1); the cart badge does not show 0 or a negative number | Public demo catalogue product, in stock; no account |
| TC-043 | Adding the same product again accumulates the badge quantity | UI | P2 | AC3 | Guest cart empty; product page open for any in-stock product | 1. Set quantity to 2 and click "Add to cart". 2. Set quantity to 3 and click "Add to cart" again. | After the second add the cart badge shows "5" (2 + 3), not "3" | Public demo catalogue product, in stock; no account |

## Assumptions

- The ticket does not state a maximum quantity or the exact validation message, so TC-042 accepts either a validation message or a reset to 1; the exact behaviour should be confirmed during exploration.
- The product page quantity field is assumed to default to 1, as the ticket does not say.
- TC-043 assumes the cart merges lines for the same product; if the app keeps separate lines, the badge total should still be 5.
