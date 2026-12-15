# Intake: EVAL-1 (eval fixture)

- **Source:** file evals/fixtures/tickets/EVAL-1.md (copied to `00-source/EVAL-1.md`)
- **Scope:** both

## Requirement summary

Shoppers search the eval shop's catalogue in the page and through `GET /api/products?q=`.

## Acceptance criteria

- **AC1:** Searching "Hammer" shows only products whose name contains "Hammer", in the page and from `GET /api/products?q=`.
- **AC2:** Search is case-insensitive: "hammer" and "HAMMER" return the same products as "Hammer".
- **AC3:** A search with no match shows "No products found." and an empty list; `GET /api/products/{id}` returns 404 with a JSON `message` for an unknown id.

## Environment

- **Base URL / API URL:** the local eval shop, from `run.env` (`BASE_URL`, `API_URL`); API paths start with `/api`
- **Auth / test account:** none
- **Browsers:** chromium
- **Off-limits areas:** none (local fixture app)
- **URL exploration approved:** no
