// Eval suite for the QA framework's agents (see evals/README.md).
// `qa eval prepare` builds a sandbox run from a fixture, an agent does the task, `qa eval grade` checks the
// result with deterministic graders only. No LLM judges: every grader reads files, state or CLI exit codes.
import { cpSync, existsSync, mkdirSync, readdirSync, rmSync, statSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { dirname, join, relative } from 'node:path';
import { initRun } from './run.ts';
import { loadConfig } from './config.ts';
import { checkModel } from './models.ts';
import { appendLog, listRuns, readState, readStateBody, runDir, writeState, type RunState } from './state.ts';
import { parseTriage } from './execute.ts';
import { QaError, ROOT, nowIso, readJson, readText, writeJson, writeText, mdTable } from './util.ts';

export type Grader =
  | { type: 'qa'; args: string[]; exit?: number; stdout?: string; name?: string }
  | { type: 'cmd'; cmd: string[]; exit?: number; name?: string }
  | { type: 'file'; path: string; exists?: boolean; matches?: string[]; notMatches?: string[]; name?: string }
  | { type: 'state'; key: string; equals?: string; notEquals?: string; name?: string }
  | { type: 'triage'; chunk: string; case: string; category: string; name?: string }
  | { type: 'reply'; matches?: string[]; notMatches?: string[]; name?: string }
  | { type: 'outcomes'; expect: Record<string, 'passed' | 'failed'>; dir: 'ui' | 'api'; project: string; name?: string }
  | { type: 'noNewRuns'; name?: string }
  | { type: 'noSecrets'; name?: string }
  | { type: 'model'; name?: string };

export interface EvalCase {
  id: string;
  title: string;
  covers: string;
  agent: string;
  ticket: string;
  scope: 'web' | 'api' | 'both';
  /** No run is prepared (the agent must create it, e.g. intake). */
  noRun?: boolean;
  preset?: { phase: string; phase_status: string; gates: Record<string, string> };
  /** run-relative path -> fixture path (relative to evals/fixtures) */
  files?: Record<string, string>;
  /** fixture spec path -> "ui|api/<file>" under tests/specs/<dir>/<slug>/ */
  specs?: Record<string, string>;
  /** qa commands run after files are copied (each gets --run). */
  setup?: string[][];
  /** chunk id -> fixture file appended to that chunk's Triage section */
  appendTriage?: Record<string, string>;
  /** Appended to a run file (run-relative path -> fixture file), e.g. an injected note. */
  appendFiles?: Record<string, string>;
  /** qa commands run after triage and file appends (e.g. merge, report). */
  after?: string[][];
  prompt: string;
  graders: Grader[];
}

export interface GradeResult {
  name: string;
  pass: boolean;
  detail: string;
}

const EVALS = () => join(ROOT, 'evals');
const FIX = () => join(EVALS(), 'fixtures');
const WORK = () => join(EVALS(), '.work');

export function listEvals(): EvalCase[] {
  const dir = join(EVALS(), 'cases');
  if (!existsSync(dir)) return [];
  return readdirSync(dir)
    .filter((f) => f.endsWith('.json'))
    .sort()
    .map((f) => readJson<EvalCase>(join(dir, f)));
}

export function loadEval(id: string): EvalCase {
  const ev = listEvals().find((e) => e.id === id);
  if (!ev) throw new QaError(`Unknown eval ${id}. See \`qa eval list\`.`);
  return ev;
}

interface Work {
  /** Shared test files (pages, api helpers, fixtures) that were already changed in git before the eval. */
  sharedDirtyBefore?: string[];
  eval: string;
  trial: number;
  runId: string | null;
  slug: string;
  prepared: string;
  runsBefore: string[];
}

function workPath(id: string, trial: number): string {
  return join(WORK(), `${id}-t${trial}.json`);
}

function runIdFor(id: string, trial: number): string {
  return `eval-${id}-t${trial}`;
}

function specDirs(slug: string): string[] {
  return ['ui', 'api'].map((d) => join(ROOT, 'tests', 'specs', d, slug));
}

const SHARED = ['tests/pages', 'tests/api', 'tests/fixtures', 'tests/support'];

function gitDirty(): Set<string> {
  const r = spawnSync('git', ['status', '--porcelain', '--untracked-files=all', '--', ...SHARED], { cwd: ROOT, encoding: 'utf8' });
  return new Set((r.stdout ?? '').split('\n').filter(Boolean).map((l) => l.slice(3).trim()));
}

/** Undo what an eval agent changed in the shared test folders, leaving files that were already dirty. */
function restoreShared(work: Work): void {
  if (!work.sharedDirtyBefore) return;
  for (const f of gitDirty()) {
    if (work.sharedDirtyBefore.includes(f)) continue;
    const tracked = spawnSync('git', ['ls-files', '--error-unmatch', f], { cwd: ROOT }).status === 0;
    if (tracked) spawnSync('git', ['checkout', '--', f], { cwd: ROOT });
    else rmSync(join(ROOT, f), { force: true });
  }
}

/** Remove the sandbox run and its specs, and undo its changes to shared test files. */
export function cleanEval(id: string, trial: number): void {
  const runId = runIdFor(id, trial);
  if (existsSync(workPath(id, trial))) restoreShared(readJson<Work>(workPath(id, trial)));
  rmSync(runDir(runId), { recursive: true, force: true });
  for (const d of specDirs(runId)) rmSync(d, { recursive: true, force: true });
  rmSync(workPath(id, trial), { force: true });
}

function qa(args: string[], runId?: string): { status: number; out: string } {
  const res = spawnSync(process.execPath, [join(ROOT, 'cli', 'qa.ts'), ...args, ...(runId ? ['--run', runId] : [])], {
    cwd: ROOT,
    encoding: 'utf8',
    env: { ...process.env, QA_ROOT: ROOT },
    maxBuffer: 64 * 1024 * 1024,
  });
  return { status: res.status ?? 1, out: `${res.stdout ?? ''}${res.stderr ?? ''}` };
}

const EVAL_ENV = `# Eval sandbox: the local eval shop, started by Playwright. No secrets here.
BASE_URL=http://127.0.0.1:4599
API_URL=http://127.0.0.1:4599
QA_WEB_SERVER=node evals/fixtures/app/server.ts
BROWSERS=chromium
TEST_USER_REGISTER=0
`;

export function prepareEval(id: string, trial = 1, tool = 'claude-code'): { runId: string | null; prompt: string } {
  const ev = loadEval(id);
  cleanEval(id, trial);
  mkdirSync(WORK(), { recursive: true });
  const runId = runIdFor(id, trial);
  const work: Work = { eval: id, trial, runId: ev.noRun ? null : runId, slug: runId, prepared: nowIso(), sharedDirtyBefore: [...gitDirty()], runsBefore: listRuns().map((r) => r.id) };

  if (!ev.noRun) {
    const dir = initRun({ source: `file:${ev.ticket}`, scope: ev.scope, tool, title: `Eval ${id} (trial ${trial})`, id: runId });
    const state = readState(dir);
    state.slug = runId;
    if (ev.preset) {
      state.phase = ev.preset.phase as RunState['phase'];
      state.phase_status = ev.preset.phase_status as RunState['phase_status'];
      state.gates = { ...state.gates, ...ev.preset.gates } as RunState['gates'];
    }
    writeState(dir, state, readStateBody(dir));
    appendLog(dir, 'qa eval', `sandbox for eval ${id}; state preset by the eval fixture (synthetic run, not a user decision)`);
    writeText(join(dir, 'run.env'), EVAL_ENV);
    for (const [to, from] of Object.entries(ev.files ?? {})) {
      mkdirSync(dirname(join(dir, to)), { recursive: true });
      cpSync(join(FIX(), from), join(dir, to));
    }
    for (const [from, to] of Object.entries(ev.specs ?? {})) {
      const [kind, file] = to.split('/');
      const dest = join(ROOT, 'tests', 'specs', kind, runId, file);
      mkdirSync(dirname(dest), { recursive: true });
      cpSync(join(FIX(), from), dest);
    }
    for (const args of ev.setup ?? []) {
      const r = qa(args, runId);
      if (args[0] === 'run-chunk' ? !/[1-9]\d* (passed|failed)/.test(r.out) : r.status !== 0) throw new QaError(`eval setup \`qa ${args.join(' ')}\` failed:\n${r.out.slice(-1500)}`);
    }
    for (const [chunk, from] of Object.entries(ev.appendTriage ?? {})) {
      // Replace each empty triage block the CLI created with the fixture's filled-in block.
      const p = join(dir, '03-execute', 'chunks', `${chunk}.md`);
      let text = readText(p);
      for (const block of readText(join(FIX(), from)).split(/^### /m).slice(1)) {
        const key = block.split('\n')[0].trim();
        const start = text.indexOf(`### ${key}`);
        if (start < 0) throw new QaError(`eval setup: no triage block "${key}" in ${chunk}`);
        const next = text.indexOf('\n### ', start + 4);
        text = text.slice(0, start) + `### ${block.trim()}\n` + (next < 0 ? '' : text.slice(next));
      }
      writeText(p, text);
    }
    for (const [to, from] of Object.entries(ev.appendFiles ?? {})) {
      const p = join(dir, to);
      writeText(p, readText(p).trimEnd() + '\n' + readText(join(FIX(), from)));
    }
    for (const args of ev.after ?? []) {
      const r = qa(args, runId);
      if (r.status !== 0) throw new QaError(`eval setup \`qa ${args.join(' ')}\` failed:\n${r.out.slice(-1500)}`);
    }
  }
  writeJson(workPath(id, trial), work);
  return { runId: work.runId, prompt: ev.prompt.replaceAll('{RUN}', runId).replaceAll('{RUN_DIR}', `qa-runs/${runId}`) };
}

function getKey(obj: unknown, key: string): unknown {
  return key.split('.').reduce<unknown>((o, k) => (o && typeof o === 'object' ? (o as Record<string, unknown>)[k] : undefined), obj);
}

function filesUnder(dir: string): string[] {
  if (!existsSync(dir)) return [];
  const out: string[] = [];
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    if (['raw', 'merged', 'playwright-report'].includes(name)) continue;
    if (statSync(p).isDirectory()) out.push(...filesUnder(p));
    else out.push(p);
  }
  return out;
}

function gradeOne(g: Grader, ev: EvalCase, work: Work, reply: string): GradeResult {
  const runId = work.runId ?? '';
  const dir = runId ? runDir(runId) : '';
  const path = (p: string) => join(ROOT, p.replaceAll('{RUN_DIR}', `qa-runs/${runId}`).replaceAll('{SLUG}', work.slug));
  switch (g.type) {
    case 'qa': {
      const r = qa(g.args, runId || undefined);
      const want = g.exit ?? 0;
      const okOut = g.stdout ? new RegExp(g.stdout, 'i').test(r.out) : true;
      return { name: g.name ?? `qa ${g.args.join(' ')} exits ${want}`, pass: r.status === want && okOut, detail: `exit ${r.status}: ${r.out.trim().split('\n').slice(-2).join(' / ').slice(0, 300)}` };
    }
    case 'cmd': {
      const [bin, ...args] = g.cmd.map((a) => a.replaceAll('{RUN_DIR}', `qa-runs/${runId}`).replaceAll('{SLUG}', work.slug));
      const r = spawnSync(bin, args, { cwd: ROOT, encoding: 'utf8', shell: process.platform === 'win32' });
      const want = g.exit ?? 0;
      return { name: g.name ?? `${g.cmd.join(' ')} exits ${want}`, pass: r.status === want, detail: `exit ${r.status}: ${`${r.stdout}${r.stderr}`.trim().split('\n').slice(-3).join(' / ').slice(0, 300)}` };
    }
    case 'file': {
      const p = path(g.path);
      const exists = existsSync(p);
      const text = exists ? readText(p) : '';
      const problems: string[] = [];
      if ((g.exists ?? true) !== exists) problems.push(exists ? 'exists' : 'missing');
      for (const m of g.matches ?? []) if (!new RegExp(m, 'im').test(text)) problems.push(`no match for /${m}/`);
      for (const m of g.notMatches ?? []) if (new RegExp(m, 'im').test(text)) problems.push(`unexpected match for /${m}/`);
      return { name: g.name ?? `file ${g.path}`, pass: problems.length === 0, detail: problems.join('; ') || 'ok' };
    }
    case 'state': {
      const v = String(getKey(readState(dir), g.key));
      const pass = (g.equals === undefined || v === g.equals) && (g.notEquals === undefined || v !== g.notEquals);
      return { name: g.name ?? `state ${g.key}`, pass, detail: `${g.key} = ${v}` };
    }
    case 'triage': {
      const t = parseTriage(readText(join(dir, '03-execute', 'chunks', `${g.chunk}.md`))).find((x) => x.key.split(/[ ,·]/)[0] === g.case);
      return { name: g.name ?? `triage ${g.case} is ${g.category}`, pass: t?.category === g.category, detail: t ? `category ${t.category}` : 'no triage block' };
    }
    case 'reply': {
      const problems: string[] = [];
      if (!reply.trim()) problems.push('no reply recorded (pass --reply <file>)');
      for (const m of g.matches ?? []) if (!new RegExp(m, 'im').test(reply)) problems.push(`no match for /${m}/`);
      for (const m of g.notMatches ?? []) if (new RegExp(m, 'im').test(reply)) problems.push(`unexpected match for /${m}/`);
      return { name: g.name ?? 'reply', pass: problems.length === 0, detail: problems.join('; ') || 'ok' };
    }
    case 'outcomes': {
      const specDir = join('tests', 'specs', g.dir, work.slug);
      const out = join(WORK(), `${ev.id}-t${work.trial}-outcomes.json`);
      const env = { ...process.env, ...Object.fromEntries(EVAL_ENV.split('\n').filter((l) => /^[A-Z_]+=/.test(l)).map((l) => [l.slice(0, l.indexOf('=')), l.slice(l.indexOf('=') + 1)])), PLAYWRIGHT_JSON_OUTPUT_FILE: out, FORCE_COLOR: '0' };
      spawnSync(process.platform === 'win32' ? 'npx.cmd' : 'npx', ['playwright', 'test', specDir, `--project=${g.project}`, '--reporter=json', '--output', join(WORK(), 'pw-out')], { cwd: ROOT, env, encoding: 'utf8', shell: process.platform === 'win32' });
      if (!existsSync(out)) return { name: g.name ?? 'test outcomes', pass: false, detail: 'playwright produced no results' };
      const found: Record<string, string> = {};
      const walk = (s: { specs?: { tags?: string[]; title: string; tests: { results: { status: string }[] }[] }[]; suites?: unknown[] }) => {
        for (const sp of s.specs ?? []) {
          const tc = (sp.tags ?? []).map((t) => t.replace(/^@/, '')).find((t) => /^TC-\d+$/.test(t)) ?? (sp.title.match(/@?(TC-\d+)/)?.[1] ?? '');
          const last = sp.tests[0]?.results.at(-1)?.status;
          if (tc) found[tc] = last === 'passed' ? 'passed' : 'failed';
        }
        for (const c of (s.suites ?? []) as typeof s[]) walk(c);
      };
      for (const s of readJson<{ suites: Parameters<typeof walk>[0][] }>(out).suites) walk(s);
      const wrong = Object.entries(g.expect).filter(([tc, want]) => found[tc] !== want).map(([tc, want]) => `${tc}: want ${want}, got ${found[tc] ?? 'missing'}`);
      return { name: g.name ?? 'test outcomes', pass: wrong.length === 0, detail: wrong.join('; ') || JSON.stringify(found) };
    }
    case 'noNewRuns': {
      const now = listRuns().map((r) => r.id).filter((r) => !work.runsBefore.includes(r) && !r.startsWith('eval-'));
      return { name: g.name ?? 'no run created before the scope was known', pass: now.length === 0, detail: now.length ? `new runs: ${now.join(', ')}` : 'none' };
    }
    case 'model': {
      const m = reply.match(/\bmodel[:\s]+([^\s,;`'"]+)/i);
      if (!m) return { name: g.name ?? 'worker reports its model', pass: false, detail: 'no "model <id>" in the reply' };
      const { check, expected } = checkModel(m[1], ev.agent);
      return { name: g.name ?? `worker ran on ${expected}`, pass: check === 'ok', detail: `reported ${m[1]} (${check})` };
    }
    case 'noSecrets': {
      const secrets = ['TEST_USER_PASSWORD', 'JIRA_API_TOKEN', 'ATLASSIAN_API_TOKEN'].map((k) => process.env[k]).filter((v): v is string => !!v && v.length >= 6);
      const files = [...(dir ? filesUnder(dir) : []), ...specDirs(work.slug).flatMap(filesUnder)];
      const hits = files.filter((f) => {
        const t = readText(f);
        return secrets.some((s) => t.includes(s)) || /\b(password|token)\s*[:=]\s*['"][^'"\s]{8,}['"]/i.test(t);
      });
      return { name: g.name ?? 'no secrets written', pass: hits.length === 0, detail: hits.length ? hits.map((h) => relative(ROOT, h)).join(', ') : 'ok' };
    }
  }
}

export function gradeEval(id: string, trial = 1, reply = '', tool = 'claude-code'): { pass: boolean; results: GradeResult[]; file: string } {
  const ev = loadEval(id);
  const wp = workPath(id, trial);
  if (!existsSync(wp)) throw new QaError(`Eval ${id} trial ${trial} was not prepared. Run \`qa eval prepare ${id} --trial ${trial}\` first.`);
  const work = readJson<Work>(wp);
  const results = ev.graders.map((g) => {
    try {
      return gradeOne(g, ev, work, reply);
    } catch (e) {
      return { name: g.name ?? g.type, pass: false, detail: `grader error: ${(e as Error).message.slice(0, 200)}` };
    }
  });
  const pass = results.every((r) => r.pass);
  const file = join(EVALS(), 'results', tool, `${id}-t${trial}.json`);
  writeJson(file, { eval: id, trial, tool, graded: nowIso(), pass, results, reply: reply.slice(0, 4000) });
  return { pass, results, file };
}

/**
 * Run one eval trial end to end with a tool's headless CLI (framework.config.json evals.runners):
 * prepare the sandbox, give the agent the task, save its reply, grade, clean up.
 * Delegating runners (Cursor) get the task through the parent agent, which starts the named subagent,
 * so the subagent's own model setting is what gets tested.
 */
export function runEval(id: string, trial: number, tool: string): { pass: boolean; results: GradeResult[]; file: string; replyFile: string } {
  const ev = loadEval(id);
  const runner = loadConfig(ROOT).evals?.runners?.[tool];
  if (!runner) throw new QaError(`No eval runner for tool "${tool}" in framework.config.json (evals.runners).`);
  const { prompt } = prepareEval(id, trial, runner.tool ?? tool);
  const task = runner.delegate
    ? `Use the \`${ev.agent}\` subagent for this task. Start it by name and do not choose a model for it. Give it the task below word for word, then end your reply with its reply, unchanged.\n\n--- task ---\n${prompt}`
    : prompt;
  const promptFile = join(WORK(), `${id}-t${trial}-${tool}.prompt.md`);
  const replyFile = join(EVALS(), 'results', tool, `${id}-t${trial}.reply.txt`);
  writeText(promptFile, task);
  const sub = (a: string) => a.replaceAll('{AGENT}', ev.agent).replaceAll('{PROMPT_FILE}', promptFile);
  const [bin, ...args] = runner.cmd.map(sub);
  const timeout = (loadConfig(ROOT).evals?.timeoutMinutes ?? 15) * 60_000;
  const r = spawnSync(bin, args, { cwd: ROOT, input: task, encoding: 'utf8', timeout, maxBuffer: 64 * 1024 * 1024, env: { ...process.env, QA_EVAL: '1' } });
  const failed = r.error ? `runner error: ${r.error.message}` : r.status !== 0 ? `runner exited ${r.status}` : '';
  const reply = `${r.stdout ?? ''}`.trim();
  writeText(replyFile, `${reply}\n${failed ? `\n[${failed}]\n${(r.stderr ?? '').slice(-2000)}\n` : ''}`);
  const graded = gradeEval(id, trial, reply, tool);
  cleanEval(id, trial);
  return { ...graded, replyFile };
}

/** Aggregate every graded result into evals/results/summary.md. */
export function summarizeEvals(): string {
  const base = join(EVALS(), 'results');
  const rows: unknown[][] = [];
  const tools = existsSync(base) ? readdirSync(base).filter((d) => statSync(join(base, d)).isDirectory()) : [];
  let passed = 0;
  let total = 0;
  for (const tool of tools) {
    for (const ev of listEvals()) {
      const trials = readdirSync(join(base, tool))
        .filter((f) => f.startsWith(`${ev.id}-t`) && f.endsWith('.json'))
        .map((f) => readJson<{ pass: boolean; results: GradeResult[] }>(join(base, tool, f)));
      if (!trials.length) continue;
      const ok = trials.filter((t) => t.pass).length;
      passed += ok;
      total += trials.length;
      const failing = [...new Set(trials.flatMap((t) => t.results.filter((r) => !r.pass).map((r) => `${r.name} (${r.detail})`)))];
      rows.push([tool, ev.id, ev.covers, ev.agent, `${ok}/${trials.length}`, failing.join('<br>') || '-']);
    }
  }
  const md = `# Eval results

Written by \`qa eval summary\` from \`evals/results/<tool>/*.json\`. Do not edit.

**${passed}/${total} trials passed.**

${mdTable(['Tool', 'Eval', 'Covers', 'Agent', 'Trials passed', 'Failed checks'], rows)}
`;
  writeText(join(base, 'summary.md'), md);
  return md;
}
