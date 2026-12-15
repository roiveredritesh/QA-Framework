# Traceability: acceptance criteria → test cases

Written by `qa lint-cases --write`. Do not edit by hand.

| AC | Criterion | Test cases | Count |
|---|---|---|---|
| AC1 | Searching "pliers" shows only products whose name contains "pliers". | TC-001, TC-002, TC-003 | 3 |
| AC2 | Filtering by category "Hand Tools" and sorting by price low→high orders results correctly. | TC-020, TC-021, TC-022 | 3 |
| AC3 | From a product page, the user can set a quantity and add it to the cart; the cart badge shows the quantity. | TC-040, TC-041, TC-042, TC-043 | 4 |
| AC4 | The cart page shows each line's unit price, quantity and the correct total. | TC-060, TC-061, TC-062 | 3 |
| AC5 | Removing a line updates the total; an empty cart shows an empty state. | TC-063, TC-064, TC-065 | 3 |

Total: 16 test cases for 5 acceptance criteria.
