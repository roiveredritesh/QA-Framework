# Generate review checklist (phase agent)

Per batch:

- [ ] Every case of the batch has exactly one test, tagged `@TC-xxx` and `@P1|P2|P3`; no extra case tags.
- [ ] The test checks what the case's **Expected** column says, not something weaker.
- [ ] Imports `test`/`expect` from `tests/fixtures`; uses page objects / API helpers, no raw locators in specs
      beyond trivial ones.
- [ ] Locators: role/label/text/test-id first; no brittle CSS/XPath without a comment. Legacy apps follow
      the order in skill `qa-app-profile`: CSS on a stable `name` before XPath, XPath only with a reason, no
      generated ids (`ctl00_...`, `j_id...`) unless the profile says they are stable. Frames go through
      `frameLocator` in the page object.
- [ ] **Flag it, don't guess:** every detail the case did not give (the button's real name, which frame,
      the exact message) was read from the real page (a snapshot in `02-generate/snapshots/`, the profile or
      exploration) and is recorded as an `annotation: { type: 'assumption', description }` on that test. A
      test that names a control the case, profile, exploration or a snapshot never showed is a rework reason.
- [ ] Steps marked `[Qn]` follow the person's answer in `test-plan.md`, not the drafter's first wording.
- [ ] Web-first assertions; no `waitForTimeout`, no `force: true`, no sleeps, no `test.only`. Postbacks:
      assert on the new content, or wait for the response or spinner the profile names.
- [ ] API: status + body + relevant headers + shape checked; negative cases assert the error body.
- [ ] Independent tests with their own data; no real personal data; secrets only via `process.env`.
- [ ] No test is weakened or skipped to make it pass. A skip needs a reason in the code.
- [ ] Files are where the conventions say; names are clear.

Phase gates: `npm run typecheck`, `npm run lint`, `npm run qa -- verify-trace` all pass.
