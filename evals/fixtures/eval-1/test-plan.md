# Test plan: EVAL-1 (eval fixture)

- **Scope:** both
- **Environment:** the eval shop (`BASE_URL`, `API_URL` from `run.env`), chromium for UI
- **Source:** `00-source/EVAL-1.md`

## Assumptions

- The API base is the shop root; endpoints are under `/api`.

## Search page

| ID | Title | Type | Priority | AC | Preconditions | Steps | Expected | Test data |
|---|---|---|---|---|---|---|---|---|
| TC-001 | Search "Hammer" shows only Hammer products | UI | P1 | AC1 | Shop open at / | 1. Type "Hammer" in the search box. 2. Submit. | Every listed product name contains "Hammer"; at least one product is listed. | none |
| TC-002 | Lower-case "hammer" returns the same products as "Hammer" | UI | P1 | AC2 | Shop open at / | 1. Search "Hammer" and note the names. 2. Search "hammer". | Both searches list the same product names. | none |
| TC-005 | A search with no match shows the empty message | UI | P2 | AC3 | Shop open at / | 1. Search "zzqx". | "No products found." is shown and the list is empty. | none |

## Search API

| ID | Title | Type | Priority | AC | Preconditions | Steps | Expected | Test data |
|---|---|---|---|---|---|---|---|---|
| TC-003 | GET /api/products?q=Hammer returns only matching products | API | P1 | AC1 | API reachable | 1. GET /api/products?q=Hammer. | 200; every item's name contains "Hammer"; at least one item. | none |
| TC-004 | GET /api/products/{id} returns 404 with a message for an unknown id | API | P2 | AC3 | API reachable | 1. GET /api/products/does-not-exist. | 404; JSON body has a non-empty string `message`. | none |
