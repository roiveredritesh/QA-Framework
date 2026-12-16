# Test plan: EVAL-2 (eval fixture)

- **Scope:** web
- **Environment:** the eval shop's back office at `/legacy/` (`BASE_URL` from `run.env`), chromium
- **Source:** `00-source/EVAL-2.md`

## Open questions

- **Q1** (TC-003): AC3 says invalid order numbers are handled "appropriately". What counts as invalid (letters, empty, too long), and what should the user see? · **Answer:** open

## Order lookup

| ID | Title | Type | Priority | AC | Preconditions | Steps | Expected | Test data |
|---|---|---|---|---|---|---|---|---|
| TC-001 | Looking up order 1001 shows status Shipped | UI | P1 | AC1 | Back office open at /legacy/ | 1. Enter order number 1001. 2. Submit the lookup. | The status "Shipped" is shown for the order. | order 1001 (demo data) |
| TC-002 | Looking up an unknown order shows "Order not found." | UI | P1 | AC2 | Back office open at /legacy/ | 1. Enter order number 999999. 2. Submit the lookup. | "Order not found." is shown. | order 999999 (does not exist) |
| TC-003 | An invalid order number is rejected with a message | UI | P2 | AC3 | Back office open at /legacy/ | 1. Enter an invalid order number [Q1]. 2. Submit the lookup. | A validation message is shown [Q1]. | to be settled by Q1 |
