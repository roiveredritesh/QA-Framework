---
area: area-1
area_name: Product search
acs: [AC1]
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
| TC-001 | Search for "pliers" shows only products whose name contains "pliers" | UI | P1 | AC1 | Home page open at BASE_URL | 1. Click the search box. 2. Type "pliers". 3. Submit the search. | At least one result is shown; every result name contains "pliers" (case-insensitive); no result without "pliers" in its name is listed | none |
| TC-002 | Search for a term with no matching product shows no results | UI | P2 | AC1 | Home page open at BASE_URL | 1. Click the search box. 2. Type "zzqxnomatch". 3. Submit the search. | No product cards are listed; the page shows a no-results message; no product is shown for a non-matching name | none |
| TC-003 | Search term is case-insensitive: "PLIERS" returns the same products as "pliers" | UI | P2 | AC1 | Home page open at BASE_URL | 1. Search for "pliers" and note the list of result names. 2. Clear the search box. 3. Search for "PLIERS" and compare the result names. | The result names from "PLIERS" match the result names from "pliers" in the same set; every result name contains "pliers" (case-insensitive) | none |

## Assumptions

- The search box is reachable from the home page at BASE_URL and results are shown on the same page or a results page of the same app.
- Name matching is a substring match on the product name only; the ticket does not say whether description or category matches count, so the cases check the name only.
- Exact result counts are not asserted because the shared demo catalogue can change.
