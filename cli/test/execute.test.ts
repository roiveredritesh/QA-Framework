import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { initRun } from '../lib/run.ts';
import { readState, writeState } from '../lib/state.ts';
import { writeChunks, runChunk, verifyChunk, mergeResults, chunkFilePath } from '../lib/execute.ts';
import { verifyTrace } from '../lib/generate.ts';
import { buildReport, checkReport } from '../lib/report.ts';
import { runEnv } from '../lib/execute.ts';
import { tempProject, INTAKE, PLAN } from './helpers.ts';

const SPEC = `import { test, expect } from '@playwright/test';
test('search pliers', { tag: ['@TC-001', '@P1'] }, async () => { expect('pliers').toContain('pli'); });
test('search nothing', { tag: ['@TC-002', '@P2'] }, async () => { expect([1], 'list should be empty').toHaveLength(0); });
test.describe('detail', () => {
  test('unknown id', { tag: ['@TC-003', '@P1'] }, async () => { expect(404).toBe(404); });
  test('known id', { tag: ['@TC-004', '@P2'] }, async () => { test.skip(true, 'needs data'); });
});
`;

test('execute pipeline: chunk → run → triage → verify → merge → report', { timeout: 180_000 }, () => {
  const root = tempProject(true);
  const dir = initRun({ source: 'paste', scope: 'api', tool: 'cursor', title: 'Pipeline' }, root);
  writeFileSync(join(dir, '00-intake.md'), INTAKE);
  writeFileSync(join(dir, '01-plan', 'test-plan.md'), PLAN);
  mkdirSync(join(root, 'tests', 'specs', 'api', 'pasted'), { recursive: true });
  writeFileSync(join(root, 'tests', 'specs', 'api', 'pasted', 'products.spec.ts'), SPEC);
  // Another ticket's spec reusing the same case ids must not count for this run.
  mkdirSync(join(root, 'tests', 'specs', 'api', 'other'), { recursive: true });
  writeFileSync(join(root, 'tests', 'specs', 'api', 'other', 'other.spec.ts'), SPEC);
  const state = readState(dir);
  state.gates = { intake: 'approved', plan: 'approved', generate: 'approved', execute: 'pending', report: 'pending' };
  state.phase = 'execute';
  state.phase_status = 'in_progress';
  writeState(dir, state);

  const trace = verifyTrace(dir, root);
  assert.deepEqual(trace.errors, []);

  const chunks = writeChunks(dir, { max: 2 }, root);
  assert.equal(chunks.length, 2);
  assert.throws(() => writeChunks(dir, {}, root), /already exist/);

  const r1 = runChunk(dir, 'chunk-01', root);
  const r2 = runChunk(dir, 'chunk-02', root);
  assert.deepEqual([r1.counts.passed + r2.counts.passed, r1.counts.failed + r2.counts.failed, r1.counts.skipped + r2.counts.skipped], [2, 1, 1]);

  const failingChunk = r1.counts.failed ? 'chunk-01' : 'chunk-02';
  assert.match(verifyChunk(dir, failingChunk, root).join('\n'), /has category ""/);

  // Merge refuses while a chunk is unverified.
  assert.match(mergeResults(dir, root).problems.join('\n'), /verify it first/);

  const file = chunkFilePath(dir, failingChunk);
  const original = readFileSync(file, 'utf8');
  const triaged = original.replace('- category:', '- category: product-bug').replace('- evidence:', '- evidence: list should be empty, got 1 item').replace('- reasoning:', '- reasoning: search returns a stale item');
  // Tampering with the facts is detected.
  writeFileSync(file, triaged.replace('| failed |', '| passed |'));
  assert.match(verifyChunk(dir, failingChunk, root).join('\n'), /edited or does not match/);
  writeFileSync(file, triaged);
  assert.deepEqual(verifyChunk(dir, failingChunk, root), []);
  assert.deepEqual(verifyChunk(dir, failingChunk === 'chunk-01' ? 'chunk-02' : 'chunk-01', root), []);

  const merged = mergeResults(dir, root);
  assert.deepEqual(merged.problems, []);
  assert.deepEqual([merged.totals.tests, merged.totals.passed, merged.totals.failed, merged.totals.skipped], [4, 2, 1, 1]);
  assert.match(readFileSync(join(dir, '03-execute', 'results.md'), 'utf8'), /product-bug/);

  const { data, problems } = buildReport(dir, {}, root);
  assert.equal(data.totals.passRate, 66.7);
  assert.ok(existsSync(join(dir, '04-report', 'playwright-report', 'index.html')));
  const html = readFileSync(join(dir, '04-report', 'summary.html'), 'utf8');
  assert.match(html, /TC-002/);
  assert.match(html, /product bug/);
  assert.match(problems.join('\n'), /Narrative block missing/);
  assert.equal(data.acs.find((a) => a.id === 'AC1')?.status, 'failing');

  const n = join(dir, '04-report', 'narrative');
  writeFileSync(join(n, 'executive-summary.md'), 'Not ready. 3 passed and 1 failed.');
  writeFileSync(join(n, 'risk-assessment.md'), '- Search returns stale items; TC-064 passed, so removal works.');
  writeFileSync(join(n, 'next-steps.md'), '- Dev: fix search.');
  assert.match(checkReport(dir, data).join('\n'), /says "3 passed" but the data says 2/);
  writeFileSync(join(n, 'executive-summary.md'), 'Not ready. 2 passed, 1 failed, 1 skipped (66.7% pass).');
  assert.deepEqual(checkReport(dir, data), []);
});

test('runEnv reads per-run settings from run.env', () => {
  const dir = mkdtempSync(join(tmpdir(), 'qa-runenv-'));
  writeFileSync(join(dir, 'run.env'), '# comment\nBASE_URL=http://127.0.0.1:4599\nQA_WEB_SERVER="node app.ts"\nnot a line\n');
  assert.deepEqual(runEnv(dir), { BASE_URL: 'http://127.0.0.1:4599', QA_WEB_SERVER: 'node app.ts' });
  assert.deepEqual(runEnv(join(dir, 'missing')), {});
});
