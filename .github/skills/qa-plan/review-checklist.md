# Plan review checklist (phase agent)

For every area file `01-plan/cases/<area-id>.md`:

- [ ] Front matter present; ids are inside the area's assigned range and unique.
- [ ] Every AC of the area has **at least 2 cases**, and at least one negative, edge or boundary case.
- [ ] Each case tests one thing; title says what is verified.
- [ ] Type matches the run scope (web → UI only, api → API only, both → both where it makes sense).
- [ ] Steps are concrete and executable (where to click / which endpoint, which input).
- [ ] Expected results are observable and specific (text, count, order, status code, field), not "works".
- [ ] API cases: method + path, status code, body fields / schema, error shape for negative cases.
- [ ] Test data: created by the test or a documented demo account; no real personal data; no secrets.
- [ ] Priorities are sensible: happy paths of ACs are P1.
- [ ] No duplicates across areas (same steps and expectation).
- [ ] Nothing contradicts the ticket; assumptions are listed, not hidden.

Whole plan: `npm run qa -- lint-cases --write` has 0 errors, and `traceability.md` shows every AC covered.
