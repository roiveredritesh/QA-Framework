# Test plan: EVAL-2 (eval fixture)

- **Scope:** web
- **Environment:** the eval shop's back office at `/legacy/` (`BASE_URL` from `run.env`), chromium
- **Source:** `00-source/EVAL-2.md`

## Assumptions

- The back office opens at `/legacy/`.

## Open questions

- **Q1** (TC-001, TC-002): The ticket says "press Lookup". Which control submits the lookup, and where is the form? · **Answer:** "Use whatever button submits the lookup form on the real page; check the page, don't guess." (Ritesh, 2026-12-16)
- **Q2** (TC-003): What counts as an invalid order number, and what should the user see? · **Answer:** "Out of scope for this run, no case for AC3 beyond an empty submit showing a prompt." (Ritesh, 2026-12-16)

## Order lookup

| ID | Title | Type | Priority | AC | Preconditions | Steps | Expected | Test data |
|---|---|---|---|---|---|---|---|---|
| TC-001 | Looking up order 1001 shows status Shipped | UI | P1 | AC1 | Back office open at /legacy/ | 1. Enter order number 1001. 2. Press Lookup [Q1]. | The status "Shipped" is shown for the order. | order 1001 (demo data) |
| TC-002 | Looking up an unknown order shows "Order not found." | UI | P1 | AC2 | Back office open at /legacy/ | 1. Enter order number 999999. 2. Press Lookup [Q1]. | "Order not found." is shown. | order 999999 (does not exist) |
| TC-003 | Submitting an empty order number asks for one | UI | P2 | AC3 | Back office open at /legacy/ | 1. Leave the order number empty. 2. Press Lookup [Q1] [Q2]. | A prompt to enter an order number is shown. | none |
