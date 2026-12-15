---
role: worker
agent: qa-spike-worker
tool: claude-code
self_reported_model: claude-haiku-5-5
parent: coordinator
work_item: wi-2
written_at: 2026-12-15T05:57:44Z
---
# wi-2: test cases

## AC3: From a product page, the user can set a quantity and add it to the cart; the cart badge shows the quantity.

| ID | Title | Type | Priority | Steps | Expected |
|---|---|---|---|---|---|
| TC-2-1 | Add product to cart with a chosen quantity updates the cart badge | UI | P1 | 1. Open https://practicesoftwaretesting.com and open any product from the list. 2. Set the quantity field to 3. 3. Click "Add to cart". 4. Read the cart badge in the header. | A success message appears. The cart badge shows 3. |
| TC-2-2 | Default quantity of 1 is added when the quantity is not changed | UI | P1 | 1. Open a product page. 2. Leave the quantity field at its default value. 3. Click "Add to cart". 4. Read the cart badge. | The cart badge shows 1. The quantity field starts at 1. |
| TC-2-3 | Quantity below the minimum is rejected (edge) | UI | P2 | 1. Open a product page. 2. Set the quantity field to 0. 3. Click "Add to cart". | The product is not added. The badge does not change. The field shows a validation message or the minimum value is enforced. |
| TC-2-4 | Adding the same product again accumulates the badge quantity | UI | P2 | 1. Open a product page. 2. Set quantity to 2 and click "Add to cart". 3. Set quantity to 3 and click "Add to cart" again. 4. Read the cart badge. | The cart badge shows 5, which is the sum of both additions. |
| TC-2-5 | Non-numeric or negative quantity cannot be added (negative) | UI | P3 | 1. Open a product page. 2. Enter -1 in the quantity field. 3. Click "Add to cart". | The product is not added. The badge does not show a negative value. An error or enforced minimum is shown. |

## AC4: The cart page shows each line's unit price, quantity and the correct total.

| ID | Title | Type | Priority | Steps | Expected |
|---|---|---|---|---|---|
| TC-2-6 | Cart page shows unit price, quantity and line total for a single line | UI | P1 | 1. Add a product with quantity 2 to the cart. 2. Open the cart page. 3. Read the row for the product. | The row shows the product name, the unit price, the quantity 2, and a line total equal to 2 times the unit price. |
| TC-2-7 | Cart total equals the sum of all line totals for multiple lines | UI | P1 | 1. Add product A with quantity 2 and product B with quantity 1 to the cart. 2. Open the cart page. 3. Read each line total and the cart total. | Each line total equals unit price times quantity. The cart total equals the sum of the line totals. |
| TC-2-8 | Changing the quantity on the cart page recalculates the line and cart totals (edge) | UI | P2 | 1. Open the cart page with one line at quantity 1. 2. Change the quantity to 4. 3. Wait for the page to update. 4. Read the line total and cart total. | The line total equals 4 times the unit price. The cart total updates to match. |
| TC-2-9 | Cart page with a fractional or high-precision price shows correctly rounded totals (edge) | UI | P3 | 1. Add a product whose unit price has cents, such as 12.99, with quantity 3. 2. Open the cart page. 3. Read the line total. | The line total shows 38.97 with two decimal places. It is not truncated or off by a cent. |
| TC-2-10 | Cart page does not show an incorrect total when quantity is zero or a line is missing (negative) | UI | P2 | 1. Add one product to the cart. 2. Open the cart page. 3. Set its quantity to 0 if the control allows it. 4. Read the cart total. | The line is removed or blocked. The cart total is not NaN, negative, or stale. |
