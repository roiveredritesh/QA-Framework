# Writer batches

Written by `qa batches`. One `qa-worker-test-writer` per batch.

| Batch | Area | Type | Cases |
|---|---|---|---|
| batch-01 | Product search | UI | TC-001 Search for "pliers" shows only products whose name contains "pliers"; TC-002 Search for a term with no matching product shows no results; TC-003 Search term is case-insensitive: "PLIERS" returns the same products as "pliers" |
| batch-02 | Category filter and price sort | UI | TC-020 Filtering by category "Hand Tools" shows only Hand Tools products; TC-021 Sorting Hand Tools results by price low to high orders them ascending; TC-022 Price sort order is kept when the Hand Tools filter is cleared |
| batch-03 | Add to cart from product page | UI | TC-040 Add a product with quantity 2 to the cart and the badge shows 2; TC-041 Default quantity is 1 and adding without changing it shows badge 1; TC-042 Quantity below 1 (0 or negative) cannot be added; TC-043 Adding the same product again accumulates the badge quantity |
| batch-04 | Cart page totals and removal | UI | TC-060 Cart page shows unit price, quantity and line total for each line; TC-061 Cart total equals the sum of all line totals; TC-062 Quantity boundary: cart line total updates correctly at quantity 1 and at the maximum allowed quantity; TC-063 Removing one line removes its amount from the cart total; TC-064 Removing the last remaining line shows the empty-cart state |
| batch-05 | Cart page totals and removal | UI | TC-065 Empty cart state is shown when opening the cart page with no items, and no total is left behind after removing lines |
