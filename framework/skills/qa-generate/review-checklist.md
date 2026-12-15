# Generate review checklist (phase agent)

Per batch:

- [ ] Every case of the batch has exactly one test, tagged `@TC-xxx` and `@P1|P2|P3`; no extra case tags.
- [ ] The test checks what the case's **Expected** column says, not something weaker.
- [ ] Imports `test`/`expect` from `tests/fixtures`; uses page objects / API helpers, no raw locators in specs
      beyond trivial ones.
- [ ] Locators: role/label/text/test-id first; no brittle CSS/XPath without a comment.
- [ ] Web-first assertions; no `waitForTimeout`, no `force: true`, no sleeps, no `test.only`.
- [ ] API: status + body + relevant headers + shape checked; negative cases assert the error body.
- [ ] Independent tests with their own data; no real personal data; secrets only via `process.env`.
- [ ] No test is weakened or skipped to make it pass. A skip needs a reason in the code.
- [ ] Files are where the conventions say; names are clear.

Phase gates: `npm run typecheck`, `npm run lint`, `npm run qa -- verify-trace` all pass.
