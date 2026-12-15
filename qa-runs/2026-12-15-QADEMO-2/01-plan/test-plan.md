# Test plan: QADEMO-2

- **Scope:** api
- **Environment:** Toolshop demo (`BASE_URL`, `API_URL` from `.env`), chromium for UI
- **Out of scope:** checkout payment, account changes, performance, accessibility audits
- **Source:** `00-intake.md` (acceptance criteria), drafted per area by Haiku case drafters, reviewed in `review.md`

## Assumptions

- The ticket (`00-source/QADEMO-2.md`) and intake give the AC wording only; the exact list field names (`current_page`, `last_page`, `per_page`, `total`, `data`) and the query parameter names (`page`, `per_page`) are assumed and must be checked against the Swagger document before the plan is approved.
- Expected status codes for invalid page values (TC-004) are given as a set because the Swagger document was not read by the drafter; the planner or reviewer should narrow them to the documented behavior.
- Only the list endpoint is covered here (`GET /products`). Search (AC2) and single-product (AC3) belong to other areas.
- All cases are read-only against the shared public demo database; no test data is created and no personal data is used.
- The public API exposes GET /products/search with a query parameter named q, as stated in AC2 of the intake.
- The exact field names and types of the Product schema and the search response schema are not in the ticket; testers must read them from the Swagger document at run time (TC-023 and TC-024 depend on it).
- The response top-level key for the product list is "data", as in the list endpoint (AC1); confirm it against Swagger.
- Behavior for an empty q value (TC-025) is not stated in the ticket; the expected result defers to Swagger, and a 5xx is treated as a failure either way.
- All cases are read-only against the shared public demo database; no cart, account or payment data is touched.
- The ticket does not state the product or error body schema, so TC-043, TC-044 and TC-045 check the documented field types written in their expected results; no test fetches the Swagger document at runtime.
- The ticket does not say which status an non-numeric or zero id returns; TC-042 assumes 404, because the ticket requires 404 for an unknown id and forbids a server error.
- Test data uses only the public demo database; no account or credentials are needed (`Auth / test account: none`).

## Product list

| ID | Title | Type | Priority | AC | Preconditions | Steps | Expected | Test data |
|---|---|---|---|---|---|---|---|---|
| TC-001 | GET /products returns a paginated list with the documented fields | API | P1 | AC1 | API_URL reachable; no auth needed | 1. Send GET $API_URL/products with no query parameters. 2. Read the JSON body. | HTTP 200, Content-Type application/json; body has a `data` array with at least one item; each item has `id`, `name` and `price`; the pagination fields `current_page`, `last_page`, `per_page`, `total` are present and `current_page` is 1 | none (public read) |
| TC-002 | GET /products with page=2 returns the second page with the same pagination fields | API | P2 | AC1 | API_URL reachable | 1. Send GET $API_URL/products?page=2. 2. Read `current_page`, `data` and `total` from the body. | HTTP 200; `current_page` is 2; `data` holds items different from page 1 (compare the `id` values with TC-001); `total` equals the `total` value returned in TC-001 | none (public read) |
| TC-003 | GET /products with a page beyond the last page returns an empty page, not an error | API | P1 | AC1 | API_URL reachable; `last_page` known from TC-001 | 1. Send GET $API_URL/products?page=<last_page + 1> using the `last_page` value from TC-001. 2. Read the body. | HTTP 200; `data` is an empty array; `total` equals the TC-001 value; no 5xx status and no HTML error page | none (public read) |
| TC-004 | GET /products with a non-numeric or negative page is rejected or handled without a server error | API | P2 | AC1 | API_URL reachable | 1. Send GET $API_URL/products?page=-1. 2. Send GET $API_URL/products?page=abc. 3. Read status and body of each. | Each response is either HTTP 200 with a valid paginated body or HTTP 400/422 with a JSON error body; no HTTP 5xx; no stack trace in the body | none (public read) |
| TC-005 | GET /products 200 response has the documented list fields and types | API | P1 | AC4 | API_URL reachable; no auth needed | 1. Send GET $API_URL/products with no query parameters. 2. Read the top-level fields and the types of each item in `data`. | HTTP 200, Content-Type application/json; top-level fields `current_page`, `data`, `from`, `last_page`, `per_page`, `to`, `total` are present; `current_page`, `from`, `last_page`, `per_page`, `to`, `total` are numbers; `data` is an array; every item in `data` has `id` (string), `name` (string), `description` (string), `price` (number), `category` (object) and `brand` (object) | none (public read) |
| TC-006 | GET /products?page=2 response also matches the list schema | API | P2 | AC4 | API_URL reachable; `last_page` from TC-001 is 2 or more | 1. Send GET $API_URL/products?page=2. 2. Check every item in `data` for the same fields and types as the items of page 1 (see TC-005). 3. Read `current_page`, `from`, `last_page`, `per_page`, `to` and `total`. | HTTP 200; every item on page 2 has the same fields and types as page 1 (`id` string, `name` string, `description` string, `price` number, `category` object, `brand` object); the pagination fields `current_page`, `from`, `last_page`, `per_page`, `to` and `total` are numbers | none (public read) |

## Product search

| ID | Title | Type | Priority | AC | Preconditions | Steps | Expected | Test data |
|---|---|---|---|---|---|---|---|---|
| TC-020 | GET /products/search?q=hammer returns only matching products | API | P1 | AC2 | API_URL reachable | 1. Send GET {API_URL}/products/search?q=hammer. 2. Read every item in the data array and its name. | HTTP 200; data array has at least one item; every item name contains "hammer" (case-insensitive) | none (public read-only) |
| TC-021 | GET /products/search with a term that matches nothing returns an empty result | API | P1 | AC2 | API_URL reachable | 1. Send GET {API_URL}/products/search?q=zzqxnomatch. 2. Read the data array. | HTTP 200; data array is empty; no product is returned for a term that matches nothing | none (public read-only) |
| TC-022 | Search term is case-insensitive | API | P2 | AC2 | API_URL reachable | 1. Send GET {API_URL}/products/search?q=hammer and record the set of ids. 2. Send GET {API_URL}/products/search?q=HAMMER and record the set of ids. 3. Compare the two sets. | Both requests return HTTP 200; the two id sets are identical and non-empty | none (public read-only) |
| TC-023 | Search response body matches the Swagger schema for the search response | API | P1 | AC4 | API_URL reachable; Swagger document of the public API available | 1. Send GET {API_URL}/products/search?q=hammer. 2. Compare the top-level keys and each item's fields and types with the search response schema in the Swagger document. | HTTP 200; Content-Type is application/json; top-level keys match the schema (data array present); every item has exactly the fields and types the schema defines (id integer, name string, price number, and so on as in Swagger); no field missing or undocumented | none (public read-only) |
| TC-024 | Search response for a term with special characters is still schema-valid JSON | API | P2 | AC4 | API_URL reachable | 1. Send GET {API_URL}/products/search?q=%27%22%3C%3E%25. 2. Parse the body as JSON. 3. Check the top-level structure against the Swagger search response schema. | Body parses as JSON (not an HTML error page); status is 200 or a documented 4xx; a 5xx is a failure; a 200 body has the same top-level structure as the schema | none (public read-only) |
| TC-025 | Search response for an empty q value follows the documented error or result shape | API | P3 | AC4 | API_URL reachable; Swagger document available | 1. Send GET {API_URL}/products/search?q= (empty value). 2. Compare status and body with the Swagger definition for q. | Status and body match what Swagger documents for an empty q (a documented 4xx error body or a documented 200 result shape); no 5xx; body is JSON | none (public read-only) |

## Product detail

| ID | Title | Type | Priority | AC | Preconditions | Steps | Expected | Test data |
|---|---|---|---|---|---|---|---|---|
| TC-040 | GET /products/{id} returns 200 for a valid id | API | P1 | AC3 | API_URL reachable; public demo database has products | 1. GET API_URL/products and read the id of the first product in data. 2. GET API_URL/products/{id} with that id. | HTTP 200; body is a single product object whose id equals the requested id | id taken from step 1 of the same test; no auth |
| TC-041 | GET /products/{id} returns 404 for an unknown id | API | P1 | AC3 | API_URL reachable | 1. GET API_URL/products/999999999. | HTTP 404; body is an error response (not a product object); no product fields in body | id 999999999 (no product has this id) |
| TC-042 | GET /products/{id} returns 404, not 200 or 5xx, for boundary and malformed ids | API | P2 | AC3 | API_URL reachable | 1. GET API_URL/products/0. 2. GET API_URL/products/-1. 3. GET API_URL/products/abc. | Each request returns HTTP 404; none returns 200 or 5xx; no product object in any body | ids 0, -1 and abc, sent as literal path segments |
| TC-043 | 200 product detail body has the documented fields with the right types | API | P1 | AC4 | API_URL reachable; public demo database has products | 1. GET API_URL/products/{id} with a valid id. 2. Check the type of each documented product field: id, name, description, price, category, brand. | HTTP 200; body contains id (string), name (string), description (string), price (number), category (object) and brand (object); Content-Type is application/json | id taken from TC-040 step 1 |
| TC-044 | 404 error body is a JSON error object with a message string | API | P2 | AC4 | API_URL reachable | 1. GET API_URL/products/999999999. 2. Check the body is a JSON object with a message field of type string and no product fields. | HTTP 404; body is a JSON object with a message string; body has no product fields (no id, name or price); Content-Type is application/json | id 999999999 |
| TC-045 | Detail field types are correct for id, numeric and boolean fields | API | P2 | AC4 | API_URL reachable | 1. GET API_URL/products/{id} with a valid id. 2. Check the types of id, price and the boolean flags is_rental and is_location_offer. | id is a non-empty string equal to the path id; price is a JSON number (not a string) and is zero or greater; is_rental and is_location_offer are JSON true or false | id taken from TC-040 step 1 |
