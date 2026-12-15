---
area: area-4
area_name: Cart page totals and removal
acs: [AC4, AC5]
written_by: qa-worker-case-drafter
self_reported_model: claude-haiku-5-5
---
# Cart page totals and removal

<!-- One row per case. Keep every cell on one line; use "1. ... 2. ..." for steps.
     Type: UI or API. Priority: P1 (must), P2 (should), P3 (nice). AC: one or more AC ids, comma separated.
     At least 2 cases per AC, and at least one of them negative, edge or boundary.
     API cases: state the method + path, the expected status code and what the body/schema must contain.
     Test data: what the test must create or use (never real personal data; credentials by .env name). -->

| ID | Title | Type | Priority | AC | Preconditions | Steps | Expected | Test data |
|---|---|---|---|---|---|---|---|---|
| TC-060 | Cart page shows unit price, quantity and line total for each line | UI | P1 | AC4 | Guest cart empty; product X with a known unit price on its product page | 1. Open product X page. 2. Set quantity to 3. 3. Click add to cart. 4. Open the cart page. | The line for product X shows the unit price as on the product page, quantity 3, and a line total equal to unit price x 3 (same currency format) | Product X chosen from the catalogue at run time (e.g. first listed hand tool) |
| TC-061 | Cart total equals the sum of all line totals | UI | P1 | AC4 | Guest cart empty | 1. Add product A with quantity 2 from its product page. 2. Add product B with quantity 1 from its product page. 3. Open the cart page. 4. Read each line total and the cart total. | Cart total equals line total A + line total B, and each line total equals its unit price x quantity; the cart total is displayed once | Products A and B are two different catalogue items with different prices |
| TC-062 | Quantity boundary: cart line total updates correctly at quantity 1 and at the maximum allowed quantity | UI | P2 | AC4 | Guest cart empty; product X on product page | 1. Add product X with quantity 1. 2. Open the cart page and note the line total. 3. Change the quantity in the cart to the maximum the field allows (or 99 if no maximum is shown). 4. Observe the line total and cart total. | At quantity 1 the line total equals the unit price; after change the line total and cart total equal unit price x the new quantity; no NaN, blank or negative value is shown | Product X; if the cart page has no quantity input, record the step as not applicable and keep the quantity-1 check only |
| TC-063 | Removing one line removes its amount from the cart total | UI | P1 | AC5 | Guest cart holds product A (qty 2) and product B (qty 1); cart total recorded before removal | 1. Open the cart page. 2. Note the total. 3. Click remove on product A's line. 4. Read the cart total. | Product A's line disappears; cart total now equals line total of product B only (total before minus product A line total); the cart badge count drops accordingly | Products A and B from the catalogue; created by the test in its own guest session |
| TC-064 | Removing the last remaining line shows the empty-cart state | UI | P1 | AC5 | Guest cart holds exactly one line (product X, qty 1) | 1. Open the cart page. 2. Click remove on the only line. 3. Observe the page. | No product lines are shown; the empty-cart message or illustration is displayed; no cart total or checkout action is shown for an empty cart (or the total reads zero); the page does not error | Product X; test owns its guest session cart |
| TC-065 | Empty cart state is shown when opening the cart page with no items, and no total is left behind after removing lines | UI | P2 | AC5 | Fresh guest session with an empty cart (no items added) | 1. Open the cart page directly. 2. Read the page content. 3. Add product X, open the cart page, remove the line, then reload the cart page. | With no items the empty-cart state is shown on first load; after add and remove plus reload the empty-cart state is still shown and the total is zero or absent, not the stale amount | Product X; fresh guest session |

## Assumptions

- The cart is a guest cart held per browser session; each case starts from an empty guest cart and does not depend on other cases.
- Product prices and the currency format are read at run time from the product page; no fixed price is assumed.
- The UI shows a per-line total and a cart total on the cart page; if the buggy copy shows only one of them, the case fails and that is a finding.
- TC-062 assumes the quantity input on the cart page allows editing; if it does not, only the quantity-1 check applies.
- No checkout or payment step is used; no account is created or changed.
