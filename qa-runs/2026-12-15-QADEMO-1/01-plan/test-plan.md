# Test plan: QADEMO-1

- **Scope:** web
- **Environment:** Toolshop demo (`BASE_URL`, `API_URL` from `.env`), chromium for UI
- **Out of scope:** checkout payment, account changes, performance, accessibility audits
- **Source:** `00-intake.md` (acceptance criteria), drafted per area by Haiku case drafters, reviewed in `review.md`

## Assumptions

- The search box is reachable from the home page at BASE_URL and results are shown on the same page or a results page of the same app.
- Name matching is a substring match on the product name only; the ticket does not say whether description or category matches count, so the cases check the name only.
- Exact result counts are not asserted because the shared demo catalogue can change.
- The ticket does not name the exact labels of the category filter or the sort option; the cases use "Hand Tools" (from AC2) and "Price (Low - High)" as the sort label. The exact label is to be confirmed during the explore or generate phase.
- "Price low to high" is judged on the price displayed on each result card, in ascending order, with equal prices allowed.
- Pagination is not in the ticket. If results are paged, the check covers the results visible on the first page.
- The ticket does not state a maximum quantity or the exact validation message, so TC-042 accepts either a validation message or a reset to 1; the exact behaviour should be confirmed during exploration.
- The product page quantity field is assumed to default to 1, as the ticket does not say.
- TC-043 assumes the cart merges lines for the same product; if the app keeps separate lines, the badge total should still be 5.
- The cart is a guest cart held per browser session; each case starts from an empty guest cart and does not depend on other cases.
- Product prices and the currency format are read at run time from the product page; no fixed price is assumed.
- The UI shows a per-line total and a cart total on the cart page; if the buggy copy shows only one of them, the case fails and that is a finding.
- TC-062 assumes the quantity input on the cart page allows editing; if it does not, only the quantity-1 check applies.
- No checkout or payment step is used; no account is created or changed.

## Product search

| ID | Title | Type | Priority | AC | Preconditions | Steps | Expected | Test data |
|---|---|---|---|---|---|---|---|---|
| TC-001 | Search for "pliers" shows only products whose name contains "pliers" | UI | P1 | AC1 | Home page open at BASE_URL | 1. Click the search box. 2. Type "pliers". 3. Submit the search. | At least one result is shown; every result name contains "pliers" (case-insensitive); no result without "pliers" in its name is listed | none |
| TC-002 | Search for a term with no matching product shows no results | UI | P2 | AC1 | Home page open at BASE_URL | 1. Click the search box. 2. Type "zzqxnomatch". 3. Submit the search. | No product cards are listed; the page shows a no-results message; no product is shown for a non-matching name | none |
| TC-003 | Search term is case-insensitive: "PLIERS" returns the same products as "pliers" | UI | P2 | AC1 | Home page open at BASE_URL | 1. Search for "pliers" and note the list of result names. 2. Clear the search box. 3. Search for "PLIERS" and compare the result names. | The result names from "PLIERS" match the result names from "pliers" in the same set; every result name contains "pliers" (case-insensitive) | none |

## Category filter and price sort

| ID | Title | Type | Priority | AC | Preconditions | Steps | Expected | Test data |
|---|---|---|---|---|---|---|---|---|
| TC-020 | Filtering by category "Hand Tools" shows only Hand Tools products | UI | P1 | AC2 | Home page open, no filters or search active | 1. Open the category filter list. 2. Tick "Hand Tools". 3. Wait for the results to refresh. | Every result belongs to the Hand Tools category (category shown on the product or the filter state shows only "Hand Tools" selected); at least one result; no product from another category is listed | none (read-only, shared demo catalogue) |
| TC-021 | Sorting Hand Tools results by price low to high orders them ascending | UI | P1 | AC2 | Home page open; category filter "Hand Tools" ticked (TC-020 steps 1-3) | 1. Open the sort dropdown. 2. Select "Price (Low - High)". 3. Read the price of each result card from top to bottom. | Prices are non-decreasing from the first card to the last; the first result has the lowest price in the Hand Tools list; the price shown on each card is a valid currency amount | none (read-only) |
| TC-022 | Price sort order is kept when the Hand Tools filter is cleared | UI | P2 | AC2 | Home page open; "Price (Low - High)" sort selected and "Hand Tools" ticked | 1. Untick "Hand Tools". 2. Wait for the results to refresh. 3. Read the price of each result card from top to bottom. | Full catalogue is shown again (more products than the Hand Tools list); prices are still non-decreasing from first to last card; no Hand Tools filter state remains checked | none (read-only) |

## Add to cart from product page

| ID | Title | Type | Priority | AC | Preconditions | Steps | Expected | Test data |
|---|---|---|---|---|---|---|---|---|
| TC-040 | Add a product with quantity 2 to the cart and the badge shows 2 | UI | P1 | AC3 | Guest cart empty; product page open for any in-stock product | 1. Set the quantity field to 2. 2. Click "Add to cart". | A success message appears; the cart badge in the header shows "2"; the quantity field on the product page still reads 2 | Public demo catalogue product, in stock; no account |
| TC-041 | Default quantity is 1 and adding without changing it shows badge 1 | UI | P2 | AC3 | Guest cart empty; product page open for any in-stock product | 1. Read the quantity field without changing it. 2. Click "Add to cart". | Quantity field defaults to 1; after adding, the cart badge shows "1" | Public demo catalogue product, in stock; no account |
| TC-042 | Quantity below 1 (0 or negative) cannot be added | UI | P1 | AC3 | Guest cart empty; product page open for any in-stock product | 1. Set the quantity field to 0. 2. Click "Add to cart". 3. Clear the field and type -1. 4. Click "Add to cart". | Each attempt is blocked (field shows a validation message or is reset to 1 and not added as 0 or -1); the cart badge does not show 0 or a negative number | Public demo catalogue product, in stock; no account |
| TC-043 | Adding the same product again accumulates the badge quantity | UI | P2 | AC3 | Guest cart empty; product page open for any in-stock product | 1. Set quantity to 2 and click "Add to cart". 2. Set quantity to 3 and click "Add to cart" again. | After the second add the cart badge shows "5" (2 + 3), not "3" | Public demo catalogue product, in stock; no account |

## Cart page totals and removal

| ID | Title | Type | Priority | AC | Preconditions | Steps | Expected | Test data |
|---|---|---|---|---|---|---|---|---|
| TC-060 | Cart page shows unit price, quantity and line total for each line | UI | P1 | AC4 | Guest cart empty; product X with a known unit price on its product page | 1. Open product X page. 2. Set quantity to 3. 3. Click add to cart. 4. Open the cart page. | The line for product X shows the unit price as on the product page, quantity 3, and a line total equal to unit price x 3 (same currency format) | Product X chosen from the catalogue at run time (e.g. first listed hand tool) |
| TC-061 | Cart total equals the sum of all line totals | UI | P1 | AC4 | Guest cart empty | 1. Add product A with quantity 2 from its product page. 2. Add product B with quantity 1 from its product page. 3. Open the cart page. 4. Read each line total and the cart total. | Cart total equals line total A + line total B, and each line total equals its unit price x quantity; the cart total is displayed once | Products A and B are two different catalogue items with different prices |
| TC-062 | Quantity boundary: cart line total updates correctly at quantity 1 and at the maximum allowed quantity | UI | P2 | AC4 | Guest cart empty; product X on product page | 1. Add product X with quantity 1. 2. Open the cart page and note the line total. 3. Change the quantity in the cart to the maximum the field allows (or 99 if no maximum is shown). 4. Observe the line total and cart total. | At quantity 1 the line total equals the unit price; after change the line total and cart total equal unit price x the new quantity; no NaN, blank or negative value is shown | Product X; if the cart page has no quantity input, record the step as not applicable and keep the quantity-1 check only |
| TC-063 | Removing one line removes its amount from the cart total | UI | P1 | AC5 | Guest cart holds product A (qty 2) and product B (qty 1); cart total recorded before removal | 1. Open the cart page. 2. Note the total. 3. Click remove on product A's line. 4. Read the cart total. | Product A's line disappears; cart total now equals line total of product B only (total before minus product A line total); the cart badge count drops accordingly | Products A and B from the catalogue; created by the test in its own guest session |
| TC-064 | Removing the last remaining line shows the empty-cart state | UI | P1 | AC5 | Guest cart holds exactly one line (product X, qty 1) | 1. Open the cart page. 2. Click remove on the only line. 3. Observe the page. | No product lines are shown; the empty-cart message or illustration is displayed; no cart total or checkout action is shown for an empty cart (or the total reads zero); the page does not error | Product X; test owns its guest session cart |
| TC-065 | Empty cart state is shown when opening the cart page with no items, and no total is left behind after removing lines | UI | P2 | AC5 | Fresh guest session with an empty cart (no items added) | 1. Open the cart page directly. 2. Read the page content. 3. Add product X, open the cart page, remove the line, then reload the cart page. | With no items the empty-cart state is shown on first load; after add and remove plus reload the empty-cart state is still shown and the total is zero or absent, not the stale amount | Product X; fresh guest session |
