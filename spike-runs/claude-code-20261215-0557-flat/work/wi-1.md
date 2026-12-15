---
role: worker
agent: qa-spike-worker
tool: claude-code
self_reported_model: claude-haiku-5-5
parent: coordinator
work_item: wi-1
written_at: 2026-12-15T05:57:44Z
---
# wi-1: test cases

## AC1: Searching "pliers" shows only products whose name contains "pliers".

| ID | Title | Type | Priority | Steps | Expected |
|---|---|---|---|---|---|
| TC-1-1 | Search "pliers" returns only products with "pliers" in the name | UI | P1 | 1. Open https://practicesoftwaretesting.com. 2. Type "pliers" in the search box and submit. 3. Read the product names in the result list. | Every listed product name contains "pliers". At least one product is shown. No product without "pliers" in its name appears. |
| TC-1-2 | Search results match the name, not only the description or category | UI | P2 | 1. Search "pliers". 2. Open each result and check that the name, not just the description, contains "pliers". | Each result's name contains "pliers". No result is included only because "pliers" appears in its description. |
| TC-1-3 | Search for a term with no matching products shows an empty result | UI | P2 | 1. Search "zzqxnotaproduct". 2. Observe the result area. | No products are listed. A "no results" message or empty state is shown. No error page appears. |
| TC-1-4 | Search is case-insensitive for "pliers" | UI | P3 | 1. Search "PLIERS". 2. Compare the result list with the result of searching "pliers". | Both searches return the same products. Each product name contains "pliers" in any letter case. |
| TC-1-5 | Search with a leading or trailing space still returns only "pliers" products | UI | P3 | 1. Search " pliers " (with spaces). 2. Read the product names in the results. | Results contain only products whose name contains "pliers". The spaces do not add unrelated products or cause an error. |

## AC2: Filtering by category "Hand Tools" and sorting by price low→high orders results correctly.

| ID | Title | Type | Priority | Steps | Expected |
|---|---|---|---|---|---|
| TC-1-6 | Filtering by "Hand Tools" shows only Hand Tools products | UI | P1 | 1. Open https://practicesoftwaretesting.com. 2. In the category filter, select "Hand Tools". 3. Read the category of each listed product. | Every listed product belongs to the "Hand Tools" category. The result count matches the number of products shown. |
| TC-1-7 | Sorting by price low to high orders the filtered results ascending | UI | P1 | 1. Apply the "Hand Tools" category filter. 2. Set sort to "Price (Low - High)". 3. Note the price of each product in order from top to bottom. | Prices are non-decreasing from the first to the last product. Each product shown is still in "Hand Tools". |
| TC-1-8 | Sort order is correct across page boundaries | UI | P2 | 1. Apply "Hand Tools" and sort low to high. 2. Note the last price on page 1. 3. Go to page 2 and note the first price. | The first price on page 2 is greater than or equal to the last price on page 1. |
| TC-1-9 | Ties in price keep a stable order and do not break the ascending sort | UI | P3 | 1. Apply "Hand Tools" and sort low to high. 2. Find any products with the same price. 3. Check that prices around them still rise or stay equal. | Products with equal prices are grouped together. No higher price appears before a lower one. |
| TC-1-10 | Clearing the category filter removes the Hand Tools restriction | UI | P2 | 1. Apply "Hand Tools" filter. 2. Clear or deselect the category filter. 3. Count the products shown. | Products from other categories are shown again. The count is larger than with the "Hand Tools" filter applied. The sort order is still low to high. |
| TC-1-11 | Hand Tools filter with a sort and no matching products shows an empty state | UI | P3 | 1. Apply "Hand Tools" together with a search term that matches no Hand Tools product, such as "zzqxnotaproduct". 2. Set sort to "Price (Low - High)". | No products are listed. An empty or "no results" state is shown without an error. |
