---
area: area-2
area_name: Product search
acs: [AC2, AC4]
written_by: qa-worker-case-drafter
self_reported_model: claude-haiku-5-5
---
# Product search

<!-- One row per case. Keep every cell on one line; use "1. ... 2. ..." for steps.
     Type: UI or API. Priority: P1 (must), P2 (should), P3 (nice). AC: one or more AC ids, comma separated.
     At least 2 cases per AC, and at least one of them negative, edge or boundary.
     API cases: state the method + path, the expected status code and what the body/schema must contain.
     Test data: what the test must create or use (never real personal data; credentials by .env name). -->

| ID | Title | Type | Priority | AC | Preconditions | Steps | Expected | Test data |
|---|---|---|---|---|---|---|---|---|
| TC-020 | GET /products/search?q=hammer returns only matching products | API | P1 | AC2 | API_URL reachable | 1. Send GET {API_URL}/products/search?q=hammer. 2. Read every item in the data array and its name. | HTTP 200; data array has at least one item; every item name contains "hammer" (case-insensitive) | none (public read-only) |
| TC-021 | GET /products/search with a term that matches nothing returns an empty result | API | P1 | AC2 | API_URL reachable | 1. Send GET {API_URL}/products/search?q=zzqxnomatch. 2. Read the data array. | HTTP 200; data array is empty; no product is returned for a term that matches nothing | none (public read-only) |
| TC-022 | Search term is case-insensitive | API | P2 | AC2 | API_URL reachable | 1. Send GET {API_URL}/products/search?q=hammer and record the set of ids. 2. Send GET {API_URL}/products/search?q=HAMMER and record the set of ids. 3. Compare the two sets. | Both requests return HTTP 200; the two id sets are identical and non-empty | none (public read-only) |
| TC-023 | Search response body matches the Swagger schema for the search response | API | P1 | AC4 | API_URL reachable; Swagger document of the public API available | 1. Send GET {API_URL}/products/search?q=hammer. 2. Compare the top-level keys and each item's fields and types with the search response schema in the Swagger document. | HTTP 200; Content-Type is application/json; top-level keys match the schema (data array present); every item has exactly the fields and types the schema defines (id integer, name string, price number, and so on as in Swagger); no field missing or undocumented | none (public read-only) |
| TC-024 | Search response for a term with special characters is still schema-valid JSON | API | P2 | AC4 | API_URL reachable | 1. Send GET {API_URL}/products/search?q=%27%22%3C%3E%25. 2. Parse the body as JSON. 3. Check the top-level structure against the Swagger search response schema. | Body parses as JSON (not an HTML error page); status is 200 or a documented 4xx; a 5xx is a failure; a 200 body has the same top-level structure as the schema | none (public read-only) |
| TC-025 | Search response for an empty q value follows the documented error or result shape | API | P3 | AC4 | API_URL reachable; Swagger document available | 1. Send GET {API_URL}/products/search?q= (empty value). 2. Compare status and body with the Swagger definition for q. | Status and body match what Swagger documents for an empty q (a documented 4xx error body or a documented 200 result shape); no 5xx; body is JSON | none (public read-only) |

## Assumptions

- The public API exposes GET /products/search with a query parameter named q, as stated in AC2 of the intake.
- The exact field names and types of the Product schema and the search response schema are not in the ticket; testers must read them from the Swagger document at run time (TC-023 and TC-024 depend on it).
- The response top-level key for the product list is "data", as in the list endpoint (AC1); confirm it against Swagger.
- Behavior for an empty q value (TC-025) is not stated in the ticket; the expected result defers to Swagger, and a 5xx is treated as a failure either way.
- All cases are read-only against the shared public demo database; no cart, account or payment data is touched.
