import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseAcceptanceCriteria, parseCases, lintCases, traceabilityMarkdown } from '../lib/cases.ts';
import { makeBatches, checkTrace } from '../lib/generate.ts';
import { makeChunks } from '../lib/execute.ts';
import type { FlatTest } from '../lib/playwright.ts';
import { INTAKE, PLAN } from './helpers.ts';

test('parses ACs and case tables with areas', () => {
  const acs = parseAcceptanceCriteria(INTAKE);
  assert.deepEqual(acs.map((a) => a.id), ['AC1', 'AC2']);
  const cases = parseCases(PLAN, 'plan.md');
  assert.equal(cases.length, 4);
  assert.equal(cases[0].area, 'Search');
  assert.equal(cases[2].area, 'Detail');
  assert.deepEqual(cases[0].acs, ['AC1']);
});

test('escaped pipes stay inside a cell', () => {
  const md = '## A\n\n| ID | Title | Type | Priority | AC | Steps | Expected |\n|---|---|---|---|---|---|---|\n| TC-010 | a \\| b | UI | P1 | AC1 | 1. x | y |\n';
  assert.equal(parseCases(md)[0].title, 'a | b');
});

test('lint passes a good plan and catches real problems', () => {
  const acs = parseAcceptanceCriteria(INTAKE);
  assert.deepEqual(lintCases(parseCases(PLAN), acs, 'api').errors, []);
  const bad = PLAN.replace('TC-002', 'TC-001').replace('| AC2 | none | 1. GET /products/{id}', '| AC9 | none | 1. GET /products/{id}').replace('TC-003 | Unknown id | API', 'TC-003 | Unknown id | UI');
  const errors = lintCases(parseCases(bad), acs, 'api').errors.join('\n');
  assert.match(errors, /duplicate id/);
  assert.match(errors, /unknown AC "AC9"/);
  assert.match(errors, /scope is api but the case is UI/);
  const missing = lintCases(parseCases(PLAN).filter((c) => !c.acs.includes('AC2')), acs, 'api').errors.join('\n');
  assert.match(missing, /AC2 has no test case/);
});

test('traceability lists every AC', () => {
  const md = traceabilityMarkdown(parseCases(PLAN), parseAcceptanceCriteria(INTAKE));
  assert.match(md, /\| AC1 \| Search shows matching products\. \| TC-001, TC-002 \| 2 \|/);
});

test('batches group by area and type and respect the size', () => {
  const batches = makeBatches(parseCases(PLAN), 1);
  assert.equal(batches.length, 4);
  const two = makeBatches(parseCases(PLAN), 5);
  assert.deepEqual(two.map((b) => b.cases), [['TC-001', 'TC-002'], ['TC-003', 'TC-004']]);
});

const t = (id: string, file: string, line: number, project: string, tcIds: string[]): FlatTest => ({ id, file, line, title: id, project, tcIds, tags: tcIds });

test('trace check: exactly one test per case, right project, nothing extra', () => {
  const cases = parseCases(PLAN);
  const ok = checkTrace(cases, [t('a', 'f.ts', 1, 'api', ['TC-001']), t('b', 'f.ts', 2, 'api', ['TC-002']), t('c', 'g.ts', 1, 'api', ['TC-003']), t('d', 'g.ts', 2, 'api', ['TC-004'])], 'api');
  assert.deepEqual(ok.errors, []);
  const bad = checkTrace(cases, [t('a', 'f.ts', 1, 'api', ['TC-001']), t('b', 'f.ts', 2, 'api', ['TC-001']), t('c', 'g.ts', 1, 'chromium', ['TC-003']), t('x', 'g.ts', 9, 'api', ['TC-777'])], 'api').errors.join('\n');
  assert.match(bad, /TC-001 is covered by 2 tests/);
  assert.match(bad, /TC-002 "Search nothing" has no test/);
  assert.match(bad, /TC-003 is an API case but its test is not in the api project/);
  assert.match(bad, /TC-777 is tagged/);
});

test('the same test in several browser projects counts once', () => {
  const cases = parseCases(PLAN.replace(/\| API \|/g, '| UI |'));
  const tests = ['TC-001', 'TC-002', 'TC-003', 'TC-004'].flatMap((tc, i) => ['chromium', 'firefox'].map((p) => t(`id${i}`, 'u.ts', i + 1, p, [tc])));
  assert.deepEqual(checkTrace(cases, tests, 'web').errors, []);
});

test('chunks: one project each, files kept together, max size', () => {
  const tests = [
    ...Array.from({ length: 4 }, (_, i) => t(`a${i}`, 'a.ts', i + 1, 'chromium', [`TC-00${i}`])),
    ...Array.from({ length: 3 }, (_, i) => t(`b${i}`, 'b.ts', i + 1, 'chromium', [`TC-01${i}`])),
    ...Array.from({ length: 2 }, (_, i) => t(`c${i}`, 'c.ts', i + 1, 'api', [`TC-02${i}`])),
  ];
  const chunks = makeChunks(tests, 5);
  assert.deepEqual(chunks.map((c) => [c.project, c.tests.length]), [['api', 2], ['chromium', 4], ['chromium', 3]]);
  const small = makeChunks(tests, 3);
  assert.ok(small.every((c) => c.tests.length <= 3));
  assert.equal(small.reduce((a, c) => a + c.tests.length, 0), 9);
});
