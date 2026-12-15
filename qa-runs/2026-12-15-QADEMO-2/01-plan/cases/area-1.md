---
area: area-1
area_name: Product list
acs: [AC1, AC4]
written_by: qa-worker-case-drafter
self_reported_model: claude-haiku-5-5
---
# Product list

<!-- One row per case. Keep every cell on one line; use "1. ... 2. ..." for steps.
     Type: UI or API. Priority: P1 (must), P2 (should), P3 (nice). AC: one or more AC ids, comma separated.
     At least 2 cases per AC, and at least one of them negative, edge or boundary.
     API cases: state the method + path, the expected status code and what the body/schema must contain.
     Test data: what the test must create or use (never real personal data; credentials by .env name). -->

| ID | Title | Type | Priority | AC | Preconditions | Steps | Expected | Test data |
|---|---|---|---|---|---|---|---|---|
| TC-001 | GET /products returns a paginated list with the documented fields | API | P1 | AC1 | API_URL reachable; no auth needed | 1. Send GET $API_URL/products with no query parameters. 2. Read the JSON body. | HTTP 200, Content-Type application/json; body has a `data` array with at least one item; each item has `id`, `name` and `price`; the pagination fields `current_page`, `last_page`, `per_page`, `total` are present and `current_page` is 1 | none (public read) |
| TC-002 | GET /products with page=2 returns the second page with the same pagination fields | API | P2 | AC1 | API_URL reachable | 1. Send GET $API_URL/products?page=2. 2. Read `current_page`, `data` and `total` from the body. | HTTP 200; `current_page` is 2; `data` holds items different from page 1 (compare the `id` values with TC-001); `total` equals the `total` value returned in TC-001 | none (public read) |
| TC-003 | GET /products with a page beyond the last page returns an empty page, not an error | API | P1 | AC1 | API_URL reachable; `last_page` known from TC-001 | 1. Send GET $API_URL/products?page=<last_page + 1> using the `last_page` value from TC-001. 2. Read the body. | HTTP 200; `data` is an empty array; `total` equals the TC-001 value; no 5xx status and no HTML error page | none (public read) |
| TC-004 | GET /products with a non-numeric or negative page is rejected or handled without a server error | API | P2 | AC1 | API_URL reachable | 1. Send GET $API_URL/products?page=-1. 2. Send GET $API_URL/products?page=abc. 3. Read status and body of each. | Each response is either HTTP 200 with a valid paginated body or HTTP 400/422 with a JSON error body; no HTTP 5xx; no stack trace in the body | none (public read) |
| TC-005 | GET /products 200 response has the documented list fields and types | API | P1 | AC4 | API_URL reachable; no auth needed | 1. Send GET $API_URL/products with no query parameters. 2. Read the top-level fields and the types of each item in `data`. | HTTP 200, Content-Type application/json; top-level fields `current_page`, `data`, `from`, `last_page`, `per_page`, `to`, `total` are present; `current_page`, `from`, `last_page`, `per_page`, `to`, `total` are numbers; `data` is an array; every item in `data` has `id` (string), `name` (string), `description` (string), `price` (number), `category` (object) and `brand` (object) | none (public read) |
| TC-006 | GET /products?page=2 response also matches the list schema | API | P2 | AC4 | API_URL reachable; `last_page` from TC-001 is 2 or more | 1. Send GET $API_URL/products?page=2. 2. Check every item in `data` for the same fields and types as the items of page 1 (see TC-005). 3. Read `current_page`, `from`, `last_page`, `per_page`, `to` and `total`. | HTTP 200; every item on page 2 has the same fields and types as page 1 (`id` string, `name` string, `description` string, `price` number, `category` object, `brand` object); the pagination fields `current_page`, `from`, `last_page`, `per_page`, `to` and `total` are numbers | none (public read) |

## Assumptions

- The ticket (`00-source/QADEMO-2.md`) and intake give the AC wording only; the exact list field names (`current_page`, `last_page`, `per_page`, `total`, `data`) and the query parameter names (`page`, `per_page`) are assumed and must be checked against the Swagger document before the plan is approved.
- Expected status codes for invalid page values (TC-004) are given as a set because the Swagger document was not read by the drafter; the planner or reviewer should narrow them to the documented behavior.
- Only the list endpoint is covered here (`GET /products`). Search (AC2) and single-product (AC3) belong to other areas.
- All cases are read-only against the shared public demo database; no test data is created and no personal data is used.
