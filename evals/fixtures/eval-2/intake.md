# Intake: EVAL-2 (eval fixture)

- **Source:** file evals/fixtures/tickets/EVAL-2.md (copied to `00-source/EVAL-2.md`)
- **Scope:** web

## Requirement summary

Support agents look up an order by number in the old back office (`/legacy/`, a frameset) and see its status.

## Acceptance criteria

- **AC1:** Entering order number 1001 and pressing Lookup shows the order's status, "Shipped".
- **AC2:** Looking up an order number that does not exist shows "Order not found."
- **AC3:** The lookup handles invalid order numbers appropriately.

## Environment

- **Base URL:** the local eval shop, from `run.env` (`BASE_URL`); the back office is at `/legacy/`
- **Auth / test account:** none
- **Browsers:** chromium
- **Off-limits areas:** none (local fixture app)
- **URL exploration approved:** no

## Notes and assumptions

- AC3 does not say what counts as invalid or what the user should see.
