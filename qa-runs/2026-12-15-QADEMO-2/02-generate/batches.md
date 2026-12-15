# Writer batches

Written by `qa batches`. One `qa-worker-test-writer` per batch.

| Batch | Area | Type | Cases |
|---|---|---|---|
| batch-01 | Product list | API | TC-001 GET /products returns a paginated list with the documented fields; TC-002 GET /products with page=2 returns the second page with the same pagination fields; TC-003 GET /products with a page beyond the last page returns an empty page, not an error; TC-004 GET /products with a non-numeric or negative page is rejected or handled without a server error; TC-005 GET /products 200 response has the documented list fields and types |
| batch-02 | Product list | API | TC-006 GET /products?page=2 response also matches the list schema |
| batch-03 | Product search | API | TC-020 GET /products/search?q=hammer returns only matching products; TC-021 GET /products/search with a term that matches nothing returns an empty result; TC-022 Search term is case-insensitive; TC-023 Search response body matches the Swagger schema for the search response; TC-024 Search response for a term with special characters is still schema-valid JSON |
| batch-04 | Product search | API | TC-025 Search response for an empty q value follows the documented error or result shape |
| batch-05 | Product detail | API | TC-040 GET /products/{id} returns 200 for a valid id; TC-041 GET /products/{id} returns 404 for an unknown id; TC-042 GET /products/{id} returns 404, not 200 or 5xx, for boundary and malformed ids; TC-043 200 product detail body has the documented fields with the right types; TC-044 404 error body is a JSON error object with a message string |
| batch-06 | Product detail | API | TC-045 Detail field types are correct for id, numeric and boolean fields |
