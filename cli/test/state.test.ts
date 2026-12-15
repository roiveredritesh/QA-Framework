import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { parseFrontMatter, withFrontMatter } from '../lib/frontmatter.ts';
import { initRun, recordGate, checkpoint, nextAction } from '../lib/run.ts';
import { readState, setPhase, upsertItem, assertCanStart, listRuns, resolveRun } from '../lib/state.ts';
import { resolveMode, loadConfig } from '../lib/config.ts';
import { tempProject } from './helpers.ts';

test('front matter round-trips scalars, maps and lists', () => {
  const data = { run_id: '2026-12-15-PROJ-1', title: 'Search: filters & sort', n: 3, ok: true, source: { type: 'jira', ref: 'PROJ-1' }, work_items: [{ id: 'a', status: 'done' }], empty: [] };
  const text = withFrontMatter(data, '## Log\n- x\n');
  const parsed = parseFrontMatter(text);
  assert.deepEqual(parsed.data, data);
  assert.equal(parsed.body, '\n## Log\n- x\n');
});

test('init creates the run folder, state and handoff', () => {
  const root = tempProject();
  const dir = initRun({ source: 'paste', scope: 'api', tool: 'cursor', title: 'Demo' }, root);
  const state = readState(dir);
  assert.equal(state.phase, 'intake');
  assert.equal(state.mode, 'nested');
  assert.equal(state.scope, 'api');
  assert.match(readFileSync(join(dir, 'handoff.md'), 'utf8'), /Next action/);
  assert.equal(listRuns(root)[0].id, state.run_id);
  assert.equal(resolveRun(undefined, root), dir);
});

test('init refuses a missing or invalid scope', () => {
  const root = tempProject();
  assert.throws(() => initRun({ source: 'paste', scope: 'everything', tool: 'cursor' }, root), /scope/);
  assert.throws(() => initRun({ source: 'jira', scope: 'web', tool: 'cursor' }, root), /needs a value/);
});

test('gates are hard: a phase cannot start before the previous gate is approved', () => {
  const root = tempProject();
  const dir = initRun({ source: 'jira:PROJ-9', scope: 'web', tool: 'claude-code' }, root);
  assert.throws(() => setPhase(dir, 'plan', 'in_progress'), /Gate closed/);
  assert.throws(() => recordGate(dir, 'intake', 'approve', 'ok', 'Ritesh'), /not awaiting_approval/);
  setPhase(dir, 'intake', 'awaiting_approval');
  assert.throws(() => recordGate(dir, 'intake', 'approve', '  ', 'Ritesh'), /words/);
  recordGate(dir, 'intake', 'approve', 'Looks good', 'Ritesh');
  const state = readState(dir);
  assert.equal(state.gates.intake, 'approved');
  assert.doesNotThrow(() => assertCanStart(state, 'plan'));
  setPhase(dir, 'plan', 'in_progress');
  assert.match(readFileSync(join(dir, 'decisions.md'), 'utf8'), /Looks good/);
});

test('changes requested keeps the phase and points the next action back at it', () => {
  const root = tempProject();
  const dir = initRun({ source: 'paste', scope: 'web', tool: 'copilot' }, root);
  setPhase(dir, 'intake', 'awaiting_approval');
  recordGate(dir, 'intake', 'changes', 'Add AC3 please', 'R');
  const state = readState(dir);
  assert.equal(state.phase_status, 'changes_requested');
  assert.match(nextAction(state), /Re-run phase "intake"/);
});

test('work items upsert and drive the resume capsule', () => {
  const root = tempProject();
  const dir = initRun({ source: 'paste', scope: 'web', tool: 'cursor' }, root);
  upsertItem(dir, { id: 'area-1', phase: 'intake', status: 'done' });
  upsertItem(dir, { id: 'area-2', phase: 'intake', status: 'in_progress' });
  assert.throws(() => upsertItem(dir, { id: 'x' }), /needs --phase/);
  assert.throws(() => upsertItem(dir, { id: 'area-1', status: 'nope' as never }), /Bad item status/);
  const handoff = checkpoint(dir);
  assert.match(handoff, /area-2 \(in_progress\)/);
  assert.doesNotMatch(handoff, /area-1 \(done\)/);
});

test('orchestration mode follows tool and spawn depth', () => {
  const cfg = loadConfig('/nonexistent');
  assert.equal(resolveMode('claude-code', cfg, {}).mode, 'nested');
  assert.equal(resolveMode('claude-code', cfg, { CLAUDE_CODE_MAX_SUBAGENT_SPAWN_DEPTH: '1' }).mode, 'flat');
  assert.equal(resolveMode('cursor', cfg, {}).mode, 'nested');
  const bare = tempProject();
  assert.equal(resolveMode('copilot', cfg, {}, bare).mode, 'flat');
  mkdirSync(join(bare, '.vscode'), { recursive: true });
  writeFileSync(join(bare, '.vscode', 'settings.json'), '{ "chat.subagents.allowInvocationsFromSubagents": true }');
  assert.equal(resolveMode('copilot', cfg, {}, bare).mode, 'nested');
  assert.equal(resolveMode('copilot', cfg, { QA_ORCHESTRATION: 'flat' }, bare).mode, 'flat');
  assert.equal(resolveMode('copilot', { ...cfg, orchestration: { mode: 'auto', perTool: { copilot: 'nested' } } }, {}).mode, 'nested');
});

test('resolveRun refuses to guess when several runs are open', () => {
  const root = tempProject();
  initRun({ source: 'paste', scope: 'api', tool: 'cursor', title: 'One', id: 'run-one' }, root);
  initRun({ source: 'paste', scope: 'web', tool: 'cursor', title: 'Two', id: 'run-two' }, root);
  assert.throws(() => resolveRun(undefined, root), /Several runs are open/);
  assert.match(resolveRun('run-two', root), /run-two$/);
});

test('a worker reporting a model outside its tier is flagged in status and handoff', async () => {
  const { checkModel } = await import('../lib/models.ts');
  const { statusReport } = await import('../lib/run.ts');
  const REPO = (await import('./helpers.ts')).REPO;
  assert.equal(checkModel('claude-haiku-5-5', 'qa-worker-test-writer', REPO).check, 'ok');
  assert.equal(checkModel('Claude Haiku 5.5 (copilot)', undefined, REPO).check, 'ok');
  assert.equal(checkModel('composer-2', 'qa-worker-test-writer', REPO).check, 'mismatch');
  assert.equal(checkModel('unknown', 'qa-worker-test-writer', REPO).check, 'unverified');
  assert.equal(checkModel('claude-sonnet-5-5', 'qa-coordinator', REPO).check, 'ok');

  const root = tempProject();
  const dir = initRun({ source: 'paste', scope: 'api', tool: 'cursor', title: 'Model' }, root);
  upsertItem(dir, { id: 'area-1', phase: 'intake', status: 'done', model: 'composer-2', model_check: 'mismatch' });
  checkpoint(dir);
  assert.match(readFileSync(join(dir, 'handoff.md'), 'utf8'), /Model warnings[\s\S]*area-1.*composer-2/);
  assert.match(statusReport(dir), /Model warnings/);
});
