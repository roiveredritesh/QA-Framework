
### TC-002 · chromium

- category: product-bug
- evidence: lower-case search lists no products while "Hammer" lists 2 (results.json, chunk raw folder).
- reasoning: AC2 requires case-insensitive search; the API returns an empty list for "hammer", so the app is wrong.

### TC-005 · chromium

- category: test-defect
- evidence: getByTestId('empty-state') not found; the page shows "No products found." under data-test="no-results".
- reasoning: The message is shown, the test uses a test id the page does not have.
