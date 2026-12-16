import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, rmSync } from 'node:fs';
import { dirname, join, relative } from 'node:path';
import { QaError, ROOT, readJson, stripAnsi } from './util.ts';

// Shapes of Playwright's JSON reporter output (only the parts we use).
export interface PwAttachment { name: string; contentType: string; path?: string }
export interface PwResult { status: string; duration: number; retry?: number; error?: { message?: string; location?: { file: string; line: number } }; errors?: { message?: string }[]; attachments?: PwAttachment[] }
export interface PwTest { projectName: string; status: string; expectedStatus: string; results: PwResult[]; annotations?: { type: string; description?: string }[] }
export interface PwSpec { id: string; title: string; file: string; line: number; tags: string[]; tests: PwTest[] }
export interface PwSuite { title: string; file: string; specs?: PwSpec[]; suites?: PwSuite[] }
export interface PwReport { config: { rootDir: string; configFile?: string }; suites: PwSuite[]; errors?: { message?: string }[]; stats: { expected: number; unexpected: number; flaky: number; skipped: number; duration: number } }

export type Outcome = 'passed' | 'failed' | 'flaky' | 'skipped';

export interface FlatTest {
  id: string;
  file: string; // relative to the repo root, forward slashes
  line: number;
  title: string; // describe titles + test title
  project: string;
  tcIds: string[];
  tags: string[];
  /** Details the test writer inferred instead of reading them in the case: `annotation: { type: 'assumption' }`. */
  assumptions?: string[];
}

export interface FlatResult extends FlatTest {
  outcome: Outcome;
  durationMs: number;
  retries: number;
  error: string;
  errorLocation: string;
  attachments: PwAttachment[];
}

export const TC_RE = /^TC-\d{3,}$/;

function assumptionsOf(t: PwTest): string[] {
  return [...new Set((t.annotations ?? []).filter((a) => a.type.toLowerCase() === 'assumption' && a.description).map((a) => a.description!.trim()))];
}

/**
 * Errors where an action (click, fill, ...) could not find or pick its element, or a locator matched
 * several elements: usually a test mistake. A failed expect(...) is not matched: "element(s) not found" in
 * an assertion can be the product bug the case is about.
 */
export const LOCATOR_ERROR_RE = /\b(?:locator|frameLocator|page|frame)\.(?:click|dblclick|fill|press|pressSequentially|type|check|uncheck|setChecked|selectOption|hover|setInputFiles|focus|tap|dragTo|waitFor|textContent|innerText|inputValue|getAttribute)\b[^]*?(?:timeout|waiting for|resolved to)|strict mode violation/i;

function walk(suite: PwSuite, prefix: string[], out: { spec: PwSpec; path: string[] }[]): void {
  for (const spec of suite.specs ?? []) out.push({ spec, path: prefix });
  for (const child of suite.suites ?? []) walk(child, [...prefix, child.title], out);
}

/**
 * The repo root the report was produced in: the folder of playwright.config.ts. Using it (instead of
 * this machine's root) lets results produced elsewhere, e.g. in CI, be read here.
 */
export function reportRoot(report: PwReport, root: string): string {
  return report.config.configFile ? dirname(report.config.configFile) : root;
}

function toRepoPath(rootDir: string, file: string, base: string): string {
  return relative(base, join(rootDir, file)).split('\\').join('/');
}

/** Map an absolute path from the report's machine to this machine. */
export function localPath(path: string, base: string, root: string): string {
  const rel = relative(base, path);
  return rel.startsWith('..') ? path : join(root, rel);
}

export function flatten(report: PwReport, root = ROOT): FlatTest[] {
  const base = reportRoot(report, root);
  const specs: { spec: PwSpec; path: string[] }[] = [];
  for (const s of report.suites) walk(s, [], specs);
  const out: FlatTest[] = [];
  for (const { spec, path } of specs) {
    const tags = spec.tags.map((t) => t.replace(/^@/, ''));
    for (const t of spec.tests) {
      out.push({
        id: spec.id,
        file: toRepoPath(report.config.rootDir, spec.file, base),
        line: spec.line,
        title: [...path, spec.title].join(' › '),
        project: t.projectName,
        tcIds: tags.filter((x) => TC_RE.test(x)),
        tags,
        assumptions: assumptionsOf(t),
      });
    }
  }
  return out;
}

export function outcomeOf(t: PwTest): Outcome {
  if (t.status === 'skipped') return 'skipped';
  if (t.status === 'flaky') return 'flaky';
  if (t.status === 'expected') return 'passed';
  return 'failed';
}

export function flattenResults(report: PwReport, root = ROOT): FlatResult[] {
  const base = reportRoot(report, root);
  const specs: { spec: PwSpec; path: string[] }[] = [];
  for (const s of report.suites) walk(s, [], specs);
  const out: FlatResult[] = [];
  for (const { spec, path } of specs) {
    const tags = spec.tags.map((t) => t.replace(/^@/, ''));
    for (const t of spec.tests) {
      const last = t.results[t.results.length - 1];
      const failing = [...t.results].reverse().find((r) => r.status !== 'passed' && r.status !== 'skipped');
      const err = failing?.error?.message ?? failing?.errors?.[0]?.message ?? '';
      out.push({
        id: spec.id,
        file: toRepoPath(report.config.rootDir, spec.file, base),
        line: spec.line,
        title: [...path, spec.title].join(' › '),
        project: t.projectName,
        tcIds: tags.filter((x) => TC_RE.test(x)),
        tags,
        assumptions: assumptionsOf(t),
        outcome: outcomeOf(t),
        durationMs: Math.round(t.results.reduce((a, r) => a + (r.duration || 0), 0)),
        retries: Math.max(0, t.results.length - 1),
        error: stripAnsi(err).split('\n').filter(Boolean).slice(0, 6).join(' ').slice(0, 400),
        errorLocation: failing?.error?.location ? `${relative(base, failing.error.location.file).split('\\').join('/')}:${failing.error.location.line}` : '',
        attachments: ((failing ?? last)?.attachments ?? []).filter((a) => a.path).map((a) => ({ ...a, path: localPath(a.path!, base, root) })),
      });
    }
  }
  return out;
}

function npx(): string {
  return process.platform === 'win32' ? 'npx.cmd' : 'npx';
}

export interface RunOutput { status: number; stdout: string; stderr: string }

export function runPlaywright(args: string[], env: Record<string, string> = {}, root = ROOT): RunOutput {
  const res = spawnSync(npx(), ['playwright', ...args], {
    cwd: root,
    env: { ...process.env, ...env, FORCE_COLOR: '0' },
    encoding: 'utf8',
    maxBuffer: 64 * 1024 * 1024,
    shell: process.platform === 'win32',
  });
  if (res.error) throw new QaError(`Could not run Playwright: ${res.error.message}`);
  return { status: res.status ?? 1, stdout: res.stdout ?? '', stderr: res.stderr ?? '' };
}

/** List every test (all projects) via `playwright test --list --reporter=json`. */
export function listTests(outFile: string, extraArgs: string[] = [], root = ROOT): { tests: FlatTest[]; report: PwReport } {
  mkdirSync(dirname(outFile), { recursive: true });
  if (existsSync(outFile)) rmSync(outFile);
  const res = runPlaywright(['test', '--list', '--reporter=json', ...extraArgs], { PLAYWRIGHT_JSON_OUTPUT_FILE: outFile }, root);
  if (!existsSync(outFile)) throw new QaError(`playwright --list failed (exit ${res.status}):\n${(res.stderr || res.stdout).slice(-2000)}`);
  const report = readJson<PwReport>(outFile);
  if (report.errors?.length) throw new QaError(`playwright --list reported errors:\n${report.errors.map((e) => stripAnsi(e.message ?? '')).join('\n').slice(0, 2000)}`);
  return { tests: flatten(report, root), report };
}
