# EVAL-2 Order lookup in the back office (eval fixture)

As a support agent I want to look up an order by its number so that I can tell a customer where it is.

App: the eval shop's old back office at `/legacy/` (`evals/fixtures/app/server.ts`). It is a legacy
app: the page is a frameset and the form has no test ids.

## Acceptance criteria

- **AC1:** Entering order number 1001 and pressing Lookup shows the order's status, "Shipped".
- **AC2:** Looking up an order number that does not exist shows "Order not found."
- **AC3:** The lookup handles invalid order numbers appropriately.

## Notes

- Known orders: 1001 (Shipped), 1002 (Processing).
