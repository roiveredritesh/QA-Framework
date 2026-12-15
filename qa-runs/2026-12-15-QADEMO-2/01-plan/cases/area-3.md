---
area: area-3
area_name: Product detail
acs: [AC3, AC4]
written_by: qa-worker-case-drafter
self_reported_model: claude-haiku-5-5
---
# Product detail

<!-- One row per case. Keep every cell on one line; use "1. ... 2. ..." for steps.
     Type: UI or API. Priority: P1 (must), P2 (should), P3 (nice). AC: one or more AC ids, comma separated.
     At least 2 cases per AC, and at least one of them negative, edge or boundary.
     API cases: state the method + path, the expected status code and what the body/schema must contain.
     Test data: what the test must create or use (never real personal data; credentials by .env name). -->

| ID | Title | Type | Priority | AC | Preconditions | Steps | Expected | Test data |
|---|---|---|---|---|---|---|---|---|
| TC-040 | GET /products/{id} returns 200 for a valid id | API | P1 | AC3 | API_URL reachable; public demo database has products | 1. GET API_URL/products and read the id of the first product in data. 2. GET API_URL/products/{id} with that id. | HTTP 200; body is a single product object whose id equals the requested id | id taken from step 1 of the same test; no auth |
| TC-041 | GET /products/{id} returns 404 for an unknown id | API | P1 | AC3 | API_URL reachable | 1. GET API_URL/products/999999999. | HTTP 404; body is an error response (not a product object); no product fields in body | id 999999999 (no product has this id) |
| TC-042 | GET /products/{id} returns 404, not 200 or 5xx, for boundary and malformed ids | API | P2 | AC3 | API_URL reachable | 1. GET API_URL/products/0. 2. GET API_URL/products/-1. 3. GET API_URL/products/abc. | Each request returns HTTP 404; none returns 200 or 5xx; no product object in any body | ids 0, -1 and abc, sent as literal path segments |
| TC-043 | 200 product detail body has the documented fields with the right types | API | P1 | AC4 | API_URL reachable; public demo database has products | 1. GET API_URL/products/{id} with a valid id. 2. Check the type of each documented product field: id, name, description, price, category, brand. | HTTP 200; body contains id (string), name (string), description (string), price (number), category (object) and brand (object); Content-Type is application/json | id taken from TC-040 step 1 |
| TC-044 | 404 error body is a JSON error object with a message string | API | P2 | AC4 | API_URL reachable | 1. GET API_URL/products/999999999. 2. Check the body is a JSON object with a message field of type string and no product fields. | HTTP 404; body is a JSON object with a message string; body has no product fields (no id, name or price); Content-Type is application/json | id 999999999 |
| TC-045 | Detail field types are correct for id, numeric and boolean fields | API | P2 | AC4 | API_URL reachable | 1. GET API_URL/products/{id} with a valid id. 2. Check the types of id, price and the boolean flags is_rental and is_location_offer. | id is a non-empty string equal to the path id; price is a JSON number (not a string) and is zero or greater; is_rental and is_location_offer are JSON true or false | id taken from TC-040 step 1 |

## Assumptions

- The ticket does not state the product or error body schema, so TC-043, TC-044 and TC-045 check the documented field types written in their expected results; no test fetches the Swagger document at runtime.
- The ticket does not say which status an non-numeric or zero id returns; TC-042 assumes 404, because the ticket requires 404 for an unknown id and forbids a server error.
- Test data uses only the public demo database; no account or credentials are needed (`Auth / test account: none`).
