# Traceability: acceptance criteria → test cases

Written by `qa lint-cases --write`. Do not edit by hand.

| AC | Criterion | Test cases | Count |
|---|---|---|---|
| AC1 | `GET /products` returns a paginated list with the documented fields. | TC-001, TC-002, TC-003, TC-004 | 4 |
| AC2 | `GET /products/search?q=<term>` returns only matching products. | TC-020, TC-021, TC-022 | 3 |
| AC3 | `GET /products/{id}` returns 200 for a valid id and 404 for an unknown id. | TC-040, TC-041, TC-042 | 3 |
| AC4 | Responses match the schema in the Swagger docs. | TC-005, TC-006, TC-023, TC-024, TC-025, TC-043, TC-044, TC-045 | 8 |

Total: 18 test cases for 4 acceptance criteria.
