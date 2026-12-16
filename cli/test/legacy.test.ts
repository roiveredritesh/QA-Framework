// App profiles, open questions ("flag it, don't guess"), assumptions and locator triage.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { answerQuestion, caseQuestionRefs, lintQuestions, parseCases, parseQuestions } from '../lib/cases.ts';
import { checkTrace, writeBatches } from '../lib/generate.ts';
import { triageHint } from '../lib/execute.ts';
import { LOCATOR_ERROR_RE, type FlatResult, type FlatTest } from '../lib/playwright.ts';
import { appSlug, checkProfile, initProfile, noteProfile, profileEnv } from '../lib/profile.ts';
import { initRun, recordGate } from '../lib/run.ts';
import { readState, setPhase, writeState } from '../lib/state.ts';
import { parseSteps, suggestLocator } from '../lib/snapshot.ts';
import { copyInto, tempProject, INTAKE } from './helpers.ts';

const PLAN_Q = `# Test plan

## Open questions

- **Q1** (TC-002): Which button submits the lookup? · **Answer:** open
- **Q2** (TC-001): Is 1001 a real order? · **Answer:** "Yes, demo data" (Ritesh, 2026-12-16)

## Lookup

| ID | Title | Type | Priority | AC | Preconditions | Steps | Expected | Test data |
|---|---|---|---|---|---|---|---|---|
| TC-001 | Known order | UI | P1 | AC1 | none | 1. Enter 1001 [Q2]. 2. Submit. | Shipped | none |
| TC-002 | Unknown order | UI | P1 | AC2 | none | 1. Enter 9. 2. Press Lookup [Q1]. | Order not found. | none |
`;

test('open questions parse with their cases and status', () => {
  const qs = parseQuestions(PLAN_Q, 'p.md');
  assert.deepEqual(qs.map((q) => [q.id, q.cases.join(','), q.open]), [['Q1', 'TC-002', true], ['Q2', 'TC-001', false]]);
  assert.match(qs[1].answer, /Yes, demo data/);
  assert.deepEqual(caseQuestionRefs(parseCases(PLAN_Q, 'p.md')[1]), ['Q1']);
  // A question without an Answer part, or "TBD", is open.
  assert.equal(parseQuestions('## Open questions\n\n- **Q3**: What is invalid?\n- **Q4** (TC-001): x · **Answer:** TBD\n')[1].open, true);
  assert.equal(parseQuestions('## Open questions\n\n- **Q3**: What is invalid?\n')[0].open, true);
});

test('lint ties [Qn] markers and questions together', () => {
  const cases = parseCases(PLAN_Q, 'p.md');
  assert.deepEqual(lintQuestions(cases, parseQuestions(PLAN_Q, 'p.md')).errors, []);
  const bad = PLAN_Q.replace('Press Lookup [Q1]', 'Press Lookup [Q7]').replace('(TC-001): Is', '(TC-099): Is');
  const errors = lintQuestions(parseCases(bad, 'p.md'), parseQuestions(bad, 'p.md')).errors.join('\n');
  assert.match(errors, /marked \[Q7\] but "## Open questions" has no Q7/);
  assert.match(errors, /refers to TC-099/);
});

function planRun(plan: string) {
  const root = tempProject();
  const dir = initRun({ source: 'jira:LEG-1', scope: 'web', tool: 'claude-code' }, root);
  writeFileSync(join(dir, '00-intake.md'), INTAKE);
  writeFileSync(join(dir, '01-plan', 'test-plan.md'), plan);
  setPhase(dir, 'intake', 'awaiting_approval');
  recordGate(dir, 'intake', 'approve', 'ok', 'Ritesh');
  setPhase(dir, 'plan', 'in_progress');
  setPhase(dir, 'plan', 'awaiting_approval');
  return { root, dir };
}

test('the plan gate cannot be approved while a question is open; answers are recorded verbatim', () => {
  const { root, dir } = planRun(PLAN_Q);
  assert.throws(() => recordGate(dir, 'plan', 'approve', 'approve', 'Ritesh'), /1 open question\(s\): Q1/);
  // "changes" and "stop" are always allowed.
  answerQuestion(dir, 'Q1', 'The Go button, it submits the form', 'Ritesh', '2026-12-16');
  assert.match(readFileSync(join(dir, '01-plan', 'test-plan.md'), 'utf8'), /\*\*Q1\*\* \(TC-002\): Which button submits the lookup\? · \*\*Answer:\*\* "The Go button, it submits the form" \(Ritesh, 2026-12-16\)/);
  recordGate(dir, 'plan', 'approve', 'approve', 'Ritesh');
  assert.equal(readState(dir).gates.plan, 'approved');
  assert.equal(writeBatches(dir, false, root).length, 1);
});

test('batches refuse open questions', () => {
  const { root, dir } = planRun(PLAN_Q);
  const state = readState(dir);
  state.gates.plan = 'approved';
  state.phase_status = 'approved';
  writeState(dir, state);
  assert.throws(() => writeBatches(dir, false, root), /Open questions .* Q1/);
});

const ft = (over: Partial<FlatResult>): FlatResult => ({ id: 'a', file: 'f.ts', line: 1, title: 't', project: 'chromium', tcIds: ['TC-001'], tags: ['TC-001'], outcome: 'failed', durationMs: 1, retries: 0, error: '', errorLocation: '', attachments: [], ...over });

test('assumptions from annotations show in the trace check and the triage hint', () => {
  const cases = parseCases(PLAN_Q);
  const tests: FlatTest[] = [ft({ assumptions: ['Lookup is the "Go" button'] }), ft({ id: 'b', line: 2, tcIds: ['TC-002'], tags: ['TC-002'] })];
  assert.deepEqual(checkTrace(cases, tests, 'web').assumptions, [['TC-001', 'f.ts:1', 'Lookup is the "Go" button']]);
  assert.match(triageHint(ft({ assumptions: ['Lookup is the "Go" button'] })), /the writer assumed: Lookup is the "Go" button/);
  assert.equal(triageHint(ft({ error: 'Error: expect(locator).toBeVisible() failed Locator: getByText(\'Order not found.\') Error: element(s) not found' })), '');
  assert.match(triageHint(ft({ error: "Error: locator.click: Test timeout of 30000ms exceeded. Call log: - waiting for getByRole('button', { name: 'Lookup' })" })), /locator failure/);
  assert.ok(LOCATOR_ERROR_RE.test('Error: locator.fill: Error: strict mode violation: getByRole(\'textbox\') resolved to 2 elements'));
});

test('app profiles: created from the template, checked, noted, and feed the test id attribute', () => {
  const root = tempProject();
  copyInto(root, 'framework/skills/qa-app-profile', 'framework/skills/qa-app-profile');
  assert.equal(appSlug('https://www.Back-Office.example.com/app'), 'back-office-example-com');
  const p = initProfile('back-office', 'https://bo.example.com', root);
  assert.equal(p.created, true);
  assert.equal(initProfile('back-office', '', root).created, false);
  assert.throws(() => initProfile('Back Office', '', root), /lower case/);
  assert.deepEqual(checkProfile('back-office', root).errors, []);
  noteProfile('back-office', 'frames', 'Content is in frame[name="main"]', 'run-1', root);
  noteProfile('back-office', 'Stable selectors', "| Lookup | Go | `getByRole('button', { name: 'Go' })` | role + name | run-1 |", 'run-1', root);
  const text = readFileSync(p.path, 'utf8');
  assert.match(text, /## Frames and windows[\s\S]*- \d{4}-\d\d-\d\d \(run-1\): Content is in frame\[name="main"\]\n\n## Login flow/);
  assert.match(text, /\|---\|---\|---\|---\|---\|\n\| Lookup \| Go \|/);
  assert.throws(() => noteProfile('back-office', 'Login flow', 'password: hunter22', 'run-1', root), /secret/);
  assert.doesNotThrow(() => noteProfile('back-office', 'Login flow', 'Password from TEST_USER_PASSWORD', 'run-1', root));
  assert.throws(() => noteProfile('back-office', 'Nope', 'x', 'run-1', root), /No section/);
  writeFileSync(p.path, readFileSync(p.path, 'utf8').replace('test_id_attribute: none', 'test_id_attribute: data-qa').replace('## Known quirks', '## Known quirks\n\n- token: abcd1234efgh'));
  assert.deepEqual(profileEnv('back-office', root), { TEST_ID_ATTRIBUTE: 'data-qa' });
  assert.match(checkProfile('back-office', root).errors.join('\n'), /looks like it holds a secret/);
  mkdirSync(join(root, 'apps'), { recursive: true });
  assert.match(checkProfile('missing', root).errors[0], /No profile/);
});

test('snapshot steps accept frames and non-test-id targets; locators are ranked', () => {
  assert.deepEqual(parseSteps(['fill:in:frame[name="main"]|css:input[name=q]=1001', 'click:role:button:Go', 'press:search=Enter']), [
    { kind: 'fill', target: 'in:frame[name="main"]|css:input[name=q]', value: '1001' },
    { kind: 'click', target: 'role:button:Go' },
    { kind: 'press', target: 'search', value: 'Enter' },
  ]);
  const base = { tag: 'input', type: 'text', role: '', name: '', id: '', testId: '', label: '', labelKind: '', nearby: '', text: '', visible: true };
  assert.equal(suggestLocator({ ...base, testId: 'q' }).locator, "getByTestId('q')");
  assert.equal(suggestLocator({ ...base, type: 'submit', text: 'Go' }).locator, "getByRole('button', { name: 'Go' })");
  assert.equal(suggestLocator({ ...base, label: 'Order No', labelKind: 'label' }).locator, "getByLabel('Order No')");
  assert.match(suggestLocator({ ...base, name: 'ctl00$txtOrder', nearby: 'Order No:' }).note, /no label; text before it: "Order No:"/);
  assert.equal(suggestLocator({ ...base, id: 'ctl00_Main_txt' }).locator, '(none stable)');
});
