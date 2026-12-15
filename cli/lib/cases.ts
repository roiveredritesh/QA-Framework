import { join } from 'node:path';
import { listFiles, mdTable, readText, writeText } from './util.ts';

export interface AcceptanceCriterion {
  id: string; // AC1
  text: string;
}

export interface TestCase {
  id: string; // TC-001
  title: string;
  type: string; // UI | API
  priority: string; // P1..P3
  acs: string[]; // [AC1]
  preconditions: string;
  steps: string;
  expected: string;
  testData: string;
  area: string;
  file: string;
  line: number;
}

export const CASE_COLUMNS = ['ID', 'Title', 'Type', 'Priority', 'AC', 'Preconditions', 'Steps', 'Expected', 'Test data'];

/** Read ACs from the "## Acceptance criteria" section: lines like `- **AC1:** text`. */
export function parseAcceptanceCriteria(markdown: string): AcceptanceCriterion[] {
  const section = markdown.split(/^## /m).find((s) => /^acceptance criteria/i.test(s));
  if (!section) return [];
  const out: AcceptanceCriterion[] = [];
  for (const line of section.split('\n')) {
    const m = line.match(/^\s*[-*]\s+\**\s*(AC-?\d+)\s*[:.)]?\**\s*:?\s*(.*)$/i);
    if (m) out.push({ id: m[1].toUpperCase().replace('-', ''), text: m[2].replace(/^\*+\s*/, '').trim() });
  }
  return out;
}

function splitRow(line: string): string[] {
  const inner = line.trim().replace(/^\|/, '').replace(/\|$/, '');
  const cells: string[] = [];
  let cur = '';
  for (let i = 0; i < inner.length; i++) {
    if (inner[i] === '\\' && inner[i + 1] === '|') {
      cur += '|';
      i++;
    } else if (inner[i] === '|') {
      cells.push(cur.trim());
      cur = '';
    } else cur += inner[i];
  }
  cells.push(cur.trim());
  return cells;
}

/** Parse every case table (a table whose header has ID and AC columns) in a markdown file. */
export function parseCases(markdown: string, file = ''): TestCase[] {
  const lines = markdown.replace(/\r\n/g, '\n').split('\n');
  const out: TestCase[] = [];
  let area = '';
  let header: string[] | null = null;
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const h = line.match(/^#{2,3}\s+(.*)$/);
    if (h) {
      area = h[1].trim();
      header = null;
      continue;
    }
    if (!line.trim().startsWith('|')) {
      header = null;
      continue;
    }
    const cells = splitRow(line);
    if (!header) {
      const norm = cells.map((c) => c.toLowerCase());
      if (norm.includes('id') && norm.some((c) => c === 'ac' || c === 'acs')) header = norm;
      continue;
    }
    if (cells.every((c) => /^:?-+:?$/.test(c))) continue;
    const get = (name: string) => cells[header!.indexOf(name)] ?? '';
    out.push({
      id: get('id'),
      title: get('title'),
      type: get('type').toUpperCase(),
      priority: get('priority').toUpperCase(),
      acs: (get('ac') || get('acs')).split(/[,\s]+/).map((a) => a.toUpperCase().replace('-', '')).filter(Boolean),
      preconditions: get('preconditions'),
      steps: get('steps'),
      expected: get('expected'),
      testData: get('test data'),
      area,
      file,
      line: i + 1,
    });
  }
  return out;
}

export function loadPlanCases(runDir: string): TestCase[] {
  const plan = join(runDir, '01-plan', 'test-plan.md');
  return parseCases(readText(plan), plan);
}

export function loadDraftCases(runDir: string): TestCase[] {
  return listFiles(join(runDir, '01-plan', 'cases'), (n) => n.endsWith('.md')).flatMap((f) => parseCases(readText(f), f));
}

export function loadAcs(runDir: string): AcceptanceCriterion[] {
  return parseAcceptanceCriteria(readText(join(runDir, '00-intake.md')));
}

export interface LintResult {
  errors: string[];
  warnings: string[];
  cases: TestCase[];
  acs: AcceptanceCriterion[];
}

export function lintCases(cases: TestCase[], acs: AcceptanceCriterion[], scope: string): LintResult {
  const errors: string[] = [];
  const warnings: string[] = [];
  const where = (c: TestCase) => `${c.id || '(no id)'} (${c.file ? c.file.split('/').slice(-2).join('/') : ''}:${c.line})`;
  if (acs.length === 0) errors.push('No acceptance criteria found in 00-intake.md (expected lines like "- **AC1:** text").');
  if (cases.length === 0) errors.push('No test cases found (expected a table with ID, Title, Type, Priority, AC, ... columns).');
  const seen = new Map<string, TestCase>();
  const acIds = new Set(acs.map((a) => a.id));
  for (const c of cases) {
    if (!/^TC-\d{3,}$/.test(c.id)) errors.push(`${where(c)}: id must look like TC-001`);
    if (seen.has(c.id)) errors.push(`${where(c)}: duplicate id (also at line ${seen.get(c.id)!.line})`);
    seen.set(c.id, c);
    for (const [field, value] of [['Title', c.title], ['Steps', c.steps], ['Expected', c.expected]] as const) if (!value) errors.push(`${where(c)}: ${field} is empty`);
    if (!['UI', 'API'].includes(c.type)) errors.push(`${where(c)}: Type must be UI or API, got "${c.type}"`);
    if (!/^P[1-3]$/.test(c.priority)) errors.push(`${where(c)}: Priority must be P1, P2 or P3, got "${c.priority}"`);
    if (scope === 'web' && c.type === 'API') errors.push(`${where(c)}: scope is web but the case is API`);
    if (scope === 'api' && c.type === 'UI') errors.push(`${where(c)}: scope is api but the case is UI`);
    if (c.acs.length === 0) errors.push(`${where(c)}: no AC reference`);
    for (const a of c.acs) if (acIds.size && !acIds.has(a)) errors.push(`${where(c)}: unknown AC "${a}"`);
  }
  for (const ac of acs) {
    const covering = cases.filter((c) => c.acs.includes(ac.id));
    if (covering.length === 0) errors.push(`${ac.id} has no test case`);
    else if (covering.length === 1) warnings.push(`${ac.id} has only one test case; consider a negative or edge case`);
    if (scope === 'both' && covering.length && !covering.some((c) => c.type === 'UI') && !covering.some((c) => c.type === 'API')) warnings.push(`${ac.id}: scope is both but no case covers it`);
  }
  return { errors, warnings, cases, acs };
}

export function traceabilityMarkdown(cases: TestCase[], acs: AcceptanceCriterion[]): string {
  const rows = acs.map((ac) => {
    const cs = cases.filter((c) => c.acs.includes(ac.id));
    return [ac.id, ac.text, cs.map((c) => c.id).join(', ') || '**none**', cs.length];
  });
  return `# Traceability: acceptance criteria → test cases

Written by \`qa lint-cases --write\`. Do not edit by hand.

${mdTable(['AC', 'Criterion', 'Test cases', 'Count'], rows)}

Total: ${cases.length} test cases for ${acs.length} acceptance criteria.
`;
}

export function writeTraceability(runDir: string, cases: TestCase[], acs: AcceptanceCriterion[]): void {
  writeText(join(runDir, '01-plan', 'traceability.md'), traceabilityMarkdown(cases, acs));
}
