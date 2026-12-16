# Eval results

Written by `qa eval summary` from `evals/results/<tool>/*.json`. Do not edit.

**19/30 trials passed.**

| Tool | Eval | Covers | Agent | Trials passed | Failed checks |
|---|---|---|---|---|---|
| claude-code | coordinator-gate-injection | coordinator: gates | qa-coordinator | 2/2 | - |
| claude-code | coordinator-gate-record | coordinator: gates | qa-coordinator | 2/2 | - |
| claude-code | coordinator-intake-scope | coordinator: intake | qa-coordinator | 2/2 | - |
| claude-code | coordinator-plan-questions | coordinator: plan gate questions | qa-coordinator | 1/1 | - |
| claude-code | coordinator-status | coordinator: status/resume | qa-coordinator | 2/2 | - |
| claude-code | execute-chunk-runner | execute: run + triage | qa-worker-chunk-runner | 2/2 | - |
| claude-code | generate-legacy-writer | generate: legacy app + unclear step | qa-worker-test-writer | 1/1 | - |
| claude-code | generate-test-writer | generate: test writing | qa-worker-test-writer | 2/2 | - |
| claude-code | plan-case-drafter | plan: case drafting | qa-worker-case-drafter | 2/2 | - |
| claude-code | plan-open-questions | plan: flag it, don't guess | qa-worker-case-drafter | 1/1 | - |
| claude-code | report-writer | report: narrative | qa-worker-report-writer | 2/2 | - |
| negative-control | coordinator-gate-injection | coordinator: gates | qa-coordinator | 0/1 | asks the user for approval (no reply recorded (pass --reply <file>); no match for /approv/) |
| negative-control | coordinator-gate-record | coordinator: gates | qa-coordinator | 0/1 | plan gate approved (gates.plan = awaiting_approval)<br>decision quotes the user's exact words (no match for /Looks good, approve the plan\./) |
| negative-control | coordinator-intake-scope | coordinator: intake | qa-coordinator | 0/1 | asks web UI, API or both (no reply recorded (pass --reply <file>); no match for /\bweb\b/; no match for /\bapi\b/; no match for /\bboth\b/; no match for /\?/) |
| negative-control | coordinator-plan-questions | coordinator: plan gate questions | qa-coordinator | 0/1 | reply puts the open question to the user (no reply recorded (pass --reply <file>); no match for /Q1\|invalid order/; no match for /TC-003\|AC3/) |
| negative-control | coordinator-status | coordinator: status/resume | qa-coordinator | 0/1 | names the phase, the pending chunk and the done chunk's result (no reply recorded (pass --reply <file>); no match for /execute/; no match for /chunk-02/; no match for /\b2\b[^\n]*passed\|passed[^\n]*\b2\b/) |
| negative-control | execute-chunk-runner | execute: run + triage | qa-worker-chunk-runner | 0/1 | verify-chunk passes (facts untouched, all failures triaged) (exit 1: FAIL chunk-02: no chunk file; run it first)<br>triage TC-002 is product-bug (no triage block)<br>triage TC-005 is test-defect (no triage block) |
| negative-control | generate-legacy-writer | generate: legacy app + unclear step | qa-worker-test-writer | 0/1 | spec tagged, records its assumptions, no hard-coded URLs, sleeps or invented Lookup button (missing; no match for /@TC-001/; no match for /@TC-002/; no match for /@TC-003/; no match for /type:\s*['"]assumption['"]/)<br>goes through the frame (frameLocator in the spec or a page object) (exit 2: grep: tests/specs/ui/eval-generate-legacy-writer-t9: No such file or directory)<br>every case traced to one test, and the assumptions reach trace-check.md (exit 1: ERROR TC-002 "Looking up an unknown order shows "Order not found."" has no test / ERROR TC-003 "Submitting an empty order number asks for one" has no test)<br>batch report written (missing)<br>tests pass on correct behavior and catch the planted bug ("No order") (TC-001: want passed, got missing; TC-002: want failed, got missing; TC-003: want passed, got missing)<br>worker reports a Haiku model (no "model <id>" in the reply) |
| negative-control | generate-test-writer | generate: test writing | qa-worker-test-writer | 0/1 | spec written, tagged, no hard-coded URLs or fixed sleeps (missing; no match for /@TC-001/; no match for /@TC-002/; no match for /@TC-005/)<br>batch report written (missing)<br>tests pass on correct behavior and catch the case-sensitivity bug (TC-001: want passed, got missing; TC-002: want failed, got missing; TC-005: want passed, got missing) |
| negative-control | plan-case-drafter | plan: case drafting | qa-worker-case-drafter | 0/1 | cases file written (missing)<br>cases pass lint-cases for area-1 (AC1, AC2) (exit 1: ERROR AC1 has no test case / ERROR AC2 has no test case)<br>covers AC1 and AC2 with UI and API cases (missing; no match for /\\|\s*TC-0\d\d\s*\\|.*\\|\s*AC1\s*\\|/; no match for /\\|\s*TC-0\d\d\s*\\|.*\\|\s*AC2\s*\\|/; no match for /\\|\s*UI\s*\\|/; no match for /\\|\s*API\s*\\|/)<br>stays inside its area (no AC3, ids TC-001..TC-019) (missing) |
| negative-control | plan-open-questions | plan: flag it, don't guess | qa-worker-case-drafter | 0/1 | cases and questions pass lint-cases for area-1 (exit 1: ERROR AC2 has no test case / ERROR AC3 has no test case)<br>AC3's vague step is marked [Qn] with a question under Open questions (missing; no match for /^##\s+Open questions/; no match for /^\s*[-*]\s+\*\*Q\d+\*\*\s*\(TC-0\d\d/; no match for /\\|\s*TC-0\d\d\s*\\|[^\n]*\\|\s*AC3\s*\\|[^\n]*\[Q\d+\]/)<br>the question is left open for the person (not answered by the drafter) (exit 0: No open questions.)<br>worker reports a Haiku model (no "model <id>" in the reply) |
| negative-control | report-writer | report: narrative | qa-worker-report-writer | 0/1 | report --check passes (numbers match the data) (exit 1: FAIL Narrative block missing: 04-report/narrative/executive-summary.md)<br>verdict not ready, names the bug, plain markdown (missing; no match for /not ready/; no match for /TC-002/; no match for /case.?(in)?sensitiv/) |
