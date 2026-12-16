import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { loadPlanCases, loadPlanQuestions, type TestCase } from './cases.ts';
import { loadConfig } from './config.ts';
import { listTests, type FlatTest } from './playwright.ts';
import { readState, upsertItem, appendLog, ownTests, specSlug } from './state.ts';
import { QaError, ROOT, mdTable, readJson, writeJson, writeText } from './util.ts';

export interface Batch { id: string; area: string; type: string; cases: string[] }

/** Group approved cases into writer batches: same area and type together, at most batchSize each. */
export function makeBatches(cases: TestCase[], batchSize: number): Batch[] {
  const groups = new Map<string, TestCase[]>();
  for (const c of cases) {
    const key = `${c.area}\u0000${c.type}`;
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key)!.push(c);
  }
  const batches: Batch[] = [];
  for (const [key, list] of groups) {
    const [area, type] = key.split('\u0000');
    for (let i = 0; i < list.length; i += batchSize) {
      batches.push({ id: `batch-${String(batches.length + 1).padStart(2, '0')}`, area, type, cases: list.slice(i, i + batchSize).map((c) => c.id) });
    }
  }
  return batches;
}

export function writeBatches(runDir: string, force = false, root = ROOT): Batch[] {
  const jsonPath = join(runDir, '02-generate', 'batches.json');
  if (existsSync(jsonPath) && !force) throw new QaError('Batches already exist. Use --force to rebuild them (this resets generate work items).');
  const cases = loadPlanCases(runDir);
  if (!cases.length) throw new QaError('No cases in 01-plan/test-plan.md');
  const open = loadPlanQuestions(runDir).filter((q) => q.open);
  if (open.length) throw new QaError(`Open questions in 01-plan/test-plan.md must be answered before tests are written: ${open.map((q) => q.id).join(', ')}. Record answers with \`npm run qa -- answer <Qn> --words "..."\`.`, 3);
  const batches = makeBatches(cases, loadConfig(root).generate.batchSize);
  writeJson(jsonPath, batches);
  const byId = new Map(cases.map((c) => [c.id, c]));
  writeText(
    join(runDir, '02-generate', 'batches.md'),
    `# Writer batches

Written by \`qa batches\`. One \`qa-worker-test-writer\` per batch.

${mdTable(['Batch', 'Area', 'Type', 'Cases'], batches.map((b) => [b.id, b.area, b.type, b.cases.map((id) => `${id} ${byId.get(id)?.title ?? ''}`).join('; ')]))}
`,
  );
  const state = readState(runDir);
  for (const b of batches) {
    const prev = state.work_items.find((w) => w.id === b.id);
    upsertItem(runDir, { id: b.id, phase: 'generate', status: force || !prev ? 'pending' : prev.status, cases: b.cases.join(',') });
  }
  appendLog(runDir, 'qa batches', `${batches.length} batches for ${cases.length} cases`);
  return batches;
}

export function loadBatches(runDir: string): Batch[] {
  const p = join(runDir, '02-generate', 'batches.json');
  if (!existsSync(p)) throw new QaError('No batches yet. Run `npm run qa -- batches` first.');
  return readJson<Batch[]>(p);
}

export interface TraceResult { errors: string[]; warnings: string[]; rows: [string, string, string, string][]; assumptions: [string, string, string][] }

export function checkTrace(cases: TestCase[], tests: FlatTest[], scope: string): TraceResult {
  const errors: string[] = [];
  const warnings: string[] = [];
  const planned = new Map(cases.map((c) => [c.id, c]));
  const specsByTc = new Map<string, Map<string, FlatTest[]>>();
  for (const t of tests) {
    if (!t.tcIds.length) warnings.push(`Test without a TC tag: ${t.file}:${t.line} "${t.title}" (${t.project})`);
    for (const tc of t.tcIds) {
      if (!planned.has(tc)) errors.push(`${tc} is tagged in ${t.file}:${t.line} but is not in the approved test plan`);
      if (!specsByTc.has(tc)) specsByTc.set(tc, new Map());
      const bySpec = specsByTc.get(tc)!;
      if (!bySpec.has(t.id)) bySpec.set(t.id, []);
      bySpec.get(t.id)!.push(t);
    }
  }
  const rows: [string, string, string, string][] = [];
  for (const c of cases) {
    const bySpec = specsByTc.get(c.id);
    const specs = bySpec ? [...bySpec.values()] : [];
    if (specs.length === 0) errors.push(`${c.id} "${c.title}" has no test`);
    if (specs.length > 1) errors.push(`${c.id} is covered by ${specs.length} tests; it must be exactly one: ${specs.map((s) => `${s[0].file}:${s[0].line}`).join(', ')}`);
    const projects = [...new Set(specs.flat().map((t) => t.project))];
    if (specs.length) {
      if (c.type === 'API' && !projects.includes('api')) errors.push(`${c.id} is an API case but its test is not in the api project (${projects.join(', ')})`);
      if (c.type === 'UI' && projects.every((p) => p === 'api')) errors.push(`${c.id} is a UI case but its test only runs in the api project`);
    }
    rows.push([c.id, c.type, specs.map((s) => `${s[0].file}:${s[0].line}`).join(', ') || '—', projects.join(', ') || '—']);
  }
  if (scope === 'web' && tests.some((t) => t.project === 'api' && t.tcIds.some((tc) => planned.has(tc)))) warnings.push('Scope is web but some planned tests run in the api project');
  const assumptions: [string, string, string][] = [];
  const seenSpec = new Set<string>();
  for (const t of tests) {
    if (!t.tcIds.some((tc) => planned.has(tc)) || seenSpec.has(t.id)) continue;
    seenSpec.add(t.id);
    for (const a of t.assumptions ?? []) assumptions.push([t.tcIds.join(', '), `${t.file}:${t.line}`, a]);
  }
  return { errors, warnings, rows, assumptions };
}

export function verifyTrace(runDir: string, root = ROOT): TraceResult {
  const state = readState(runDir);
  const cases = loadPlanCases(runDir);
  const { tests: all } = listTests(join(runDir, '02-generate', 'list.json'), [], root);
  const tests = ownTests(state, all);
  const res = checkTrace(cases, tests, state.scope);
  writeText(
    join(runDir, '02-generate', 'trace-check.md'),
    `# Trace check

Written by \`qa verify-trace\` from \`playwright test --list\`, for specs under \`tests/specs/*/${specSlug(state)}/\`. Every approved case must map to exactly one test.

**Result: ${res.errors.length ? `FAIL (${res.errors.length} errors)` : 'PASS'}** · ${cases.length} cases · ${tests.length} test runs listed (tests × projects)

${res.assumptions.length ? `## Assumptions made while writing tests\n\nDetails a writer inferred from the real page because the case did not say them (\`annotation: { type: 'assumption' }\`). Check them at the generate gate.\n\n${mdTable(['Case', 'Test', 'Assumption'], res.assumptions)}\n\n` : ''}${res.errors.length ? `## Errors\n\n${res.errors.map((e) => `- ${e}`).join('\n')}\n` : ''}${res.warnings.length ? `## Warnings\n\n${res.warnings.map((e) => `- ${e}`).join('\n')}\n` : ''}
## Case → test

${mdTable(['Case', 'Type', 'Test', 'Projects'], res.rows)}
`,
  );
  return res;
}
