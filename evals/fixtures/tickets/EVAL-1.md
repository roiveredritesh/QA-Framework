# EVAL-1 Product search (eval fixture)

As a shopper I want to search the catalogue so that I can find a tool quickly.

App: the eval shop (`evals/fixtures/app/server.ts`). Web page at `/`, API under `/api`.

## Acceptance criteria

- **AC1:** Searching "Hammer" shows only products whose name contains "Hammer", in the page and from `GET /api/products?q=`.
- **AC2:** Search is case-insensitive: "hammer" and "HAMMER" return the same products as "Hammer".
- **AC3:** A search with no match shows "No products found." and an empty list; `GET /api/products/{id}` returns 404 with a JSON `message` for an unknown id.

## Notes

- Test ids use the `data-test` attribute.
