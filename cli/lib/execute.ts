import { existsSync, rmSync, readdirSync } from 'node:fs';
import { join, relative } from 'node:path';
import { loadPlanCases } from './cases.ts';
import { loadConfig } from './config.ts';
import { LOCATOR_ERROR_RE, flattenResults, listTests, runPlaywright, type FlatResult, type FlatTest, type PwReport } from './playwright.ts';
import { profileEnv } from './profile.ts';
import { parseFrontMatter, withFrontMatter } from './frontmatter.ts';
import { appendLog, readState, upsertItem, ownTests } from './state.ts';
import { QaError, ROOT, mdTable, readJson, readText, sha256, writeJson, writeText } from './util.ts';

export interface Chunk { id: string; project: string; tests: { file: string; line: number; title: string; tcIds: string[] }[] }

export const TRIAGE_CATEGORIES = ['product-bug', 'test-defect', 'environment', 'flaky'] as const;

/** Split planned tests into chunks: one project per chunk, files kept together, at most `max` tests. */
export function makeChunks(tests: FlatTest[], max: number): Chunk[] {
  const byProject = new Map<string, FlatTest[]>();
  for (const t of tests) {
    if (!byProject.has(t.project)) byProject.set(t.project, []);
    byProject.get(t.project)!.push(t);
  }
  const chunks: Chunk[] = [];
  for (const [project, list] of [...byProject].sort(([a], [b]) => a.localeCompare(b))) {
    const byFile = new Map<string, FlatTest[]>();
    for (const t of list) {
      if (!byFile.has(t.file)) byFile.set(t.file, []);
      byFile.get(t.file)!.push(t);
    }
    let current: FlatTest[] = [];
    const flush = () => {
      if (!current.length) return;
      chunks.push({ id: `chunk-${String(chunks.length + 1).padStart(2, '0')}`, project, tests: current.map((t) => ({ file: t.file, line: t.line, title: t.title, tcIds: t.tcIds })) });
      current = [];
    };
    for (const [, fileTests] of [...byFile].sort(([a], [b]) => a.localeCompare(b))) {
      if (current.length && current.length + fileTests.length > max) flush();
      for (const t of fileTests.sort((a, b) => a.line - b.line)) {
        if (current.length >= max) flush();
        current.push(t);
      }
    }
    flush();
  }
  return chunks;
}

export function writeChunks(runDir: string, opts: { force?: boolean; max?: number } = {}, root = ROOT): Chunk[] {
  const jsonPath = join(runDir, '03-execute', 'chunks.json');
  if (existsSync(jsonPath) && !opts.force) throw new QaError('Chunks already exist. Use --force to rebuild them (this resets execute work items).');
  const planned = new Set(loadPlanCases(runDir).map((c) => c.id));
  const { tests } = listTests(join(runDir, '03-execute', 'list.json'), [], root);
  const mine = ownTests(readState(runDir), tests).filter((t) => t.tcIds.some((tc) => planned.has(tc)));
  if (!mine.length) throw new QaError('No tests are tagged with this run\'s case ids. Run the generate phase first.');
  const chunks = makeChunks(mine, opts.max ?? loadConfig(root).execute.maxTestsPerChunk);
  writeJson(jsonPath, chunks);
  writeText(
    join(runDir, '03-execute', 'chunks.md'),
    `# Chunks

Written by \`qa chunk\`. One \`qa-worker-chunk-runner\` per chunk; run each with \`npm run qa -- run-chunk <id>\`.

${mdTable(['Chunk', 'Project', 'Tests', 'Files', 'Cases'], chunks.map((c) => [c.id, c.project, c.tests.length, [...new Set(c.tests.map((t) => t.file))].join(', '), c.tests.flatMap((t) => t.tcIds).join(', ')]))}

Total: ${mine.length} test runs in ${chunks.length} chunks.
`,
  );
  for (const c of chunks) upsertItem(runDir, { id: c.id, phase: 'execute', status: 'pending', project: c.project, tests: c.tests.length });
  appendLog(runDir, 'qa chunk', `${chunks.length} chunks, ${mine.length} test runs`);
  return chunks;
}

export function loadChunks(runDir: string): Chunk[] {
  const p = join(runDir, '03-execute', 'chunks.json');
  if (!existsSync(p)) throw new QaError('No chunks yet. Run `npm run qa -- chunk` first.');
  return readJson<Chunk[]>(p);
}

function rel(root: string, p: string): string {
  return relative(root, p).split('\\').join('/');
}

export function factsTable(results: FlatResult[], runDir: string): string {
  return mdTable(
    ['Case', 'Test', 'Location', 'Outcome', 'Duration', 'Error', 'Evidence'],
    results.map((r) => [
      r.tcIds.join(', ') || '—',
      r.title,
      `${r.file}:${r.line}`,
      r.outcome + (r.retries ? ` (${r.retries} retr${r.retries > 1 ? 'ies' : 'y'})` : ''),
      `${(r.durationMs / 1000).toFixed(1)}s`,
      r.error || '',
      r.attachments.map((a) => `${a.name}: ${rel(runDir, a.path!)}`).join('; '),
    ]),
  );
}

function counts(results: FlatResult[]) {
  return {
    tests: results.length,
    passed: results.filter((r) => r.outcome === 'passed').length,
    failed: results.filter((r) => r.outcome === 'failed').length,
    flaky: results.filter((r) => r.outcome === 'flaky').length,
    skipped: results.filter((r) => r.outcome === 'skipped').length,
    duration_ms: results.reduce((a, r) => a + r.durationMs, 0),
  };
}

/**
 * Optional per-run settings in `RUN/run.env` (KEY=value lines), e.g. BASE_URL for a staging run.
 * Never put secrets here: run files are committed. Secrets stay in .env or the tool's secret store.
 */
export function runEnv(runDir: string): Record<string, string> {
  const path = join(runDir, 'run.env');
  if (!existsSync(path)) return {};
  const env: Record<string, string> = {};
  for (const line of readText(path).split(/\r?\n/)) {
    const m = line.match(/^\s*([A-Z][A-Z0-9_]*)\s*=\s*(.*?)\s*$/);
    if (m) env[m[1]] = m[2].replace(/^['"]|['"]$/g, '');
  }
  return env;
}

/** CLI-written guidance inside a triage block (an HTML comment, so it is not a triage field). */
export function triageHint(r: FlatResult): string {
  const hints: string[] = [];
  if (LOCATOR_ERROR_RE.test(r.error)) hints.push('locator failure: the test did not find its element. Usually test-defect (wrong locator, frame or wait); product-bug only if the screenshot shows the element is really missing');
  if (r.assumptions?.length) hints.push(`the writer assumed: ${r.assumptions.join('; ')}. A failure here may mean the assumption was wrong (test-defect)`);
  return hints.length ? `<!-- qa hint: ${hints.join(' · ').replace(/--/g, '-')} -->\n` : '';
}

const FACTS_START = '<!-- facts: written by qa run-chunk; do not edit -->';
const FACTS_END = '<!-- /facts -->';

export function chunkFilePath(runDir: string, id: string): string {
  return join(runDir, '03-execute', 'chunks', `${id}.md`);
}

/** Run one chunk and write its factual result file. The chunk-runner adds triage only. */
export function runChunk(runDir: string, id: string, root = ROOT): { counts: ReturnType<typeof counts>; exitCode: number; file: string } {
  const chunk = loadChunks(runDir).find((c) => c.id === id);
  if (!chunk) throw new QaError(`Unknown chunk ${id}`);
  const raw = join(runDir, '03-execute', 'raw', id);
  const blob = join(runDir, '03-execute', 'raw', 'blobs', `${id}.zip`);
  if (existsSync(raw)) rmSync(raw, { recursive: true, force: true });
  if (existsSync(blob)) rmSync(blob);
  upsertItem(runDir, { id, status: 'in_progress' });
  const targets = [...new Set(chunk.tests.map((t) => `${t.file}:${t.line}`))];
  const res = runPlaywright(['test', ...targets, `--project=${chunk.project}`, '--reporter=json,blob', `--output=${rel(root, join(raw, 'test-results'))}`], {
    ...profileEnv(typeof readState(runDir).app === 'string' ? String(readState(runDir).app) : undefined, root),
    ...runEnv(runDir),
    PLAYWRIGHT_JSON_OUTPUT_FILE: join(raw, 'results.json'),
    PLAYWRIGHT_BLOB_OUTPUT_FILE: blob,
  }, root);
  const jsonPath = join(raw, 'results.json');
  if (!existsSync(jsonPath)) {
    upsertItem(runDir, { id, status: 'failed', note: 'playwright produced no results' });
    throw new QaError(`Playwright produced no results for ${id} (exit ${res.status}):\n${(res.stderr || res.stdout).slice(-2000)}`);
  }
  const report = readJson<PwReport>(jsonPath);
  const results = flattenResults(report, root);
  const c = counts(results);
  const facts = factsTable(results, runDir);
  const failures = results.filter((r) => r.outcome === 'failed' || r.outcome === 'flaky');
  const existing = parseFrontMatter(readText(chunkFilePath(runDir, id))).body;
  const oldTriage = existing.includes('## Triage') ? existing.slice(existing.indexOf('## Triage')) : '';
  const triage = failures.length
    ? `## Triage

<!-- chunk-runner: one block per failed or flaky test. category is one of: ${TRIAGE_CATEGORIES.join(' | ')}.
     Do not change anything above this section. -->

${failures
  .map((r) => {
    const key = `### ${r.tcIds.join(', ') || r.title} · ${r.project}`;
    const prev = oldTriage.split(/^### /m).find((b) => `### ${b}`.startsWith(key));
    return prev ? `### ${prev.trim()}\n` : `${key}\n\n${triageHint(r)}- category:\n- evidence:\n- reasoning:\n`;
  })
  .join('\n')}`
    : '## Triage\n\nNo failures.\n';
  const harnessErrors = (report.errors ?? []).map((e) => (e.message ?? '').split('\n')[0]).filter(Boolean);
  const fm = { chunk: id, project: chunk.project, expected_tests: chunk.tests.length, ...c, exit_code: res.status, results_json: rel(runDir, jsonPath), facts_sha256: sha256(facts) };
  writeText(
    chunkFilePath(runDir, id),
    withFrontMatter(
      fm,
      `# ${id} · ${chunk.project}

## Results

${FACTS_START}
${facts}
${FACTS_END}
${harnessErrors.length ? `\nHarness errors: ${harnessErrors.join('; ')}\n` : ''}
${triage}`,
    ),
  );
  upsertItem(runDir, { id, status: failures.length ? 'in_progress' : 'done', note: `${c.passed} passed, ${c.failed} failed, ${c.flaky} flaky, ${c.skipped} skipped` });
  appendLog(runDir, 'qa run-chunk', `${id}: ${c.passed} passed, ${c.failed} failed, ${c.flaky} flaky, ${c.skipped} skipped`);
  return { counts: c, exitCode: res.status, file: chunkFilePath(runDir, id) };
}

export interface TriageEntry { key: string; category: string; evidence: string; reasoning: string }

export function parseTriage(markdown: string): TriageEntry[] {
  const section = markdown.includes('## Triage') ? markdown.slice(markdown.indexOf('## Triage')) : '';
  return section
    .split(/^### /m)
    .slice(1)
    .map((block) => {
      const field = (name: string) => (block.match(new RegExp(`^-\\s*${name}:[ \\t]*(.*)$`, 'mi'))?.[1] ?? '').trim();
      return { key: block.split('\n')[0].trim(), category: field('category').toLowerCase(), evidence: field('evidence'), reasoning: field('reasoning') };
    });
}

/** Check a chunk file against its JSON: facts untouched, counts right, every failure triaged. */
export function verifyChunk(runDir: string, id: string, root = ROOT): string[] {
  const problems: string[] = [];
  const chunk = loadChunks(runDir).find((c) => c.id === id);
  if (!chunk) return [`Unknown chunk ${id}`];
  const text = readText(chunkFilePath(runDir, id));
  if (!text) return [`${id}: no chunk file; run it first`];
  const { data, body } = parseFrontMatter(text);
  const jsonPath = join(runDir, '03-execute', 'raw', id, 'results.json');
  if (!existsSync(jsonPath)) return [`${id}: raw results missing (${rel(runDir, jsonPath)}); rerun the chunk`];
  const results = flattenResults(readJson<PwReport>(jsonPath), root);
  const c = counts(results);
  const facts = factsTable(results, runDir);
  const between = body.split(FACTS_START)[1]?.split(FACTS_END)[0]?.trim() ?? '';
  if (between !== facts.trim()) problems.push(`${id}: results table was edited or does not match the JSON`);
  if (data.facts_sha256 !== sha256(facts)) problems.push(`${id}: facts hash mismatch`);
  for (const k of ['tests', 'passed', 'failed', 'flaky', 'skipped'] as const) if (data[k] !== c[k]) problems.push(`${id}: front matter ${k}=${data[k]} but JSON says ${c[k]}`);
  if (c.tests !== chunk.tests.length) problems.push(`${id}: expected ${chunk.tests.length} tests, JSON has ${c.tests}`);
  const listed = new Set(chunk.tests.map((t) => `${t.file}:${t.line}`));
  for (const r of results) if (!listed.has(`${r.file}:${r.line}`)) problems.push(`${id}: unexpected test ${r.file}:${r.line}`);
  const triage = parseTriage(body);
  for (const r of results.filter((x) => x.outcome === 'failed' || x.outcome === 'flaky')) {
    const key = `${r.tcIds.join(', ') || r.title} · ${r.project}`;
    const t = triage.find((e) => e.key === key);
    if (!t) problems.push(`${id}: no triage block for ${key}`);
    else {
      if (!(TRIAGE_CATEGORIES as readonly string[]).includes(t.category)) problems.push(`${id}: ${key} has category "${t.category}"; use one of ${TRIAGE_CATEGORIES.join(', ')}`);
      if (!t.evidence) problems.push(`${id}: ${key} has no evidence`);
      // A locator that found nothing is a test mistake unless a screenshot or trace shows the element is really missing.
      if (t.category === 'product-bug' && LOCATOR_ERROR_RE.test(r.error) && !/\.(png|jpe?g|zip|webm)\b|trace|screenshot/i.test(t.evidence)) problems.push(`${id}: ${key} is a locator failure triaged product-bug without a screenshot or trace in evidence; locator failures are test-defect unless the evidence shows the element is really missing`);
    }
  }
  if (!problems.length) {
    upsertItem(runDir, { id, status: 'done' });
    appendLog(runDir, 'qa verify-chunk', `${id} verified`);
  }
  return problems;
}

export interface MergeSummary { totals: ReturnType<typeof counts>; chunks: { id: string; project: string; tests: number; passed: number; failed: number; flaky: number; skipped: number }[]; problems: string[] }

/** Merge all chunk blobs into one JSON and check the totals add up. */
export function mergeResults(runDir: string, root = ROOT): MergeSummary {
  const chunks = loadChunks(runDir);
  const problems: string[] = [];
  const state = readState(runDir);
  for (const ch of chunks) {
    const item = state.work_items.find((w) => w.id === ch.id);
    if (item?.status !== 'done') problems.push(`${ch.id} is ${item?.status ?? 'missing'}; verify it first (npm run qa -- verify-chunk ${ch.id})`);
  }
  const blobDir = join(runDir, '03-execute', 'raw', 'blobs');
  const blobs = existsSync(blobDir) ? readdirSync(blobDir).filter((f) => f.endsWith('.zip')) : [];
  if (blobs.length !== chunks.length) problems.push(`Expected ${chunks.length} blob files, found ${blobs.length}`);
  if (problems.length) return { totals: counts([]), chunks: [], problems };
  const mergedJson = join(runDir, '03-execute', 'merged', 'results.json');
  const res = runPlaywright(['merge-reports', '--reporter=json', rel(root, blobDir)], { PLAYWRIGHT_JSON_OUTPUT_FILE: mergedJson }, root);
  if (!existsSync(mergedJson)) return { totals: counts([]), chunks: [], problems: [`merge-reports failed (exit ${res.status}): ${(res.stderr || res.stdout).slice(-1000)}`] };
  const merged = flattenResults(readJson<PwReport>(mergedJson), root);
  const totals = counts(merged);
  const perChunk = chunks.map((ch) => {
    const fm = parseFrontMatter(readText(chunkFilePath(runDir, ch.id))).data as Record<string, number>;
    return { id: ch.id, project: ch.project, tests: fm.tests, passed: fm.passed, failed: fm.failed, flaky: fm.flaky, skipped: fm.skipped };
  });
  const sum = (k: 'tests' | 'passed' | 'failed' | 'flaky' | 'skipped') => perChunk.reduce((a, c) => a + (c[k] ?? 0), 0);
  for (const k of ['tests', 'passed', 'failed', 'flaky', 'skipped'] as const) if (sum(k) !== totals[k]) problems.push(`Merged ${k}=${totals[k]} but chunk files add up to ${sum(k)}`);
  const expected = chunks.reduce((a, c) => a + c.tests.length, 0);
  if (totals.tests !== expected) problems.push(`Merged report has ${totals.tests} tests; chunks planned ${expected}`);
  const triage = new Map<string, TriageEntry>();
  for (const ch of chunks) for (const t of parseTriage(parseFrontMatter(readText(chunkFilePath(runDir, ch.id))).body)) triage.set(t.key, t);
  const failures = merged.filter((r) => r.outcome === 'failed' || r.outcome === 'flaky');
  writeText(
    join(runDir, '03-execute', 'results.md'),
    `# Execution results

Written by \`qa merge\` from the merged Playwright JSON (\`03-execute/merged/results.json\`). Do not edit.

**${problems.length ? `CHECK FAILED: ${problems.join('; ')}` : 'Counts verified against every chunk.'}**

${mdTable(['Total', 'Passed', 'Failed', 'Flaky', 'Skipped', 'Pass rate', 'Duration'], [[totals.tests, totals.passed, totals.failed, totals.flaky, totals.skipped, totals.tests - totals.skipped ? `${Math.round((totals.passed / (totals.tests - totals.skipped)) * 1000) / 10}%` : '—', `${(totals.duration_ms / 1000).toFixed(1)}s`]])}

## By chunk

${mdTable(['Chunk', 'Project', 'Tests', 'Passed', 'Failed', 'Flaky', 'Skipped'], perChunk.map((c) => [c.id, c.project, c.tests, c.passed, c.failed, c.flaky, c.skipped]))}

## Failures and flaky tests

${failures.length ? mdTable(['Case', 'Project', 'Outcome', 'Category', 'Error'], failures.map((r) => { const t = triage.get(`${r.tcIds.join(', ') || r.title} · ${r.project}`); return [r.tcIds.join(', '), r.project, r.outcome, t?.category ?? '?', r.error]; })) : 'None.'}
`,
  );
  appendLog(runDir, 'qa merge', `${totals.tests} tests: ${totals.passed} passed, ${totals.failed} failed, ${totals.flaky} flaky, ${totals.skipped} skipped${problems.length ? ` · PROBLEMS: ${problems.length}` : ''}`);
  return { totals, chunks: perChunk, problems };
}
