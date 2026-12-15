---
area: <area-id>
area_name: <area name>
acs: [AC1, AC2]
written_by: qa-worker-case-drafter
self_reported_model: <your model id, or unknown>
---
# <area name>

<!-- One row per case. Keep every cell on one line; use "1. ... 2. ..." for steps.
     Type: UI or API. Priority: P1 (must), P2 (should), P3 (nice). AC: one or more AC ids, comma separated.
     At least 2 cases per AC, and at least one of them negative, edge or boundary.
     API cases: state the method + path, the expected status code and what the body/schema must contain.
     Test data: what the test must create or use (never real personal data; credentials by .env name). -->

| ID | Title | Type | Priority | AC | Preconditions | Steps | Expected | Test data |
|---|---|---|---|---|---|---|---|---|
| TC-001 | Search for "pliers" shows only matching products | UI | P1 | AC1 | Home page open | 1. Type "pliers" in the search box. 2. Submit. | Every result name contains "pliers" (case-insensitive); at least one result | none |

## Assumptions

- <anything you assumed that the ticket did not say>
