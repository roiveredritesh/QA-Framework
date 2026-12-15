# QADEMO-2 · Products API supports listing, search and detail

- **Type:** Story
- **Scope:** api
- **API:** https://api.practicesoftwaretesting.com (Swagger: https://api.practicesoftwaretesting.com/api/documentation)

## Acceptance criteria

- **AC1:** `GET /products` returns a paginated list with the documented fields.
- **AC2:** `GET /products/search?q=<term>` returns only matching products.
- **AC3:** `GET /products/{id}` returns 200 for a valid id and 404 for an unknown id.
- **AC4:** Responses match the schema in the Swagger docs.
