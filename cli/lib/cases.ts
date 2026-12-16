import { join } from 'node:path';
import { QaError, listFiles, mdTable, readText, writeText } from './util.ts';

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

// ---------------------------------------------------------------------------------------------
// Open questions: "flag it, don't guess". A drafter that cannot tell from the ticket where or how a
// step happens writes its best reading, marks the step with [Q1], and adds a line under
// "## Open questions". The human settles each one at the plan gate (`qa answer`).

export interface OpenQuestion {
  id: string; // Q1
  cases: string[]; // [TC-004]
  text: string;
  answer: string; // '' while open
  open: boolean;
  file: string;
  line: number;
}

const QUESTION_RE = /^\s*[-*]\s+\**\s*(Q\d+)\s*\**\s*(?:\(([^)]*)\))?\s*:?\s*(.*)$/i;
const OPEN_ANSWERS = /^(open|tbd|todo|pending|\?|-|—|\(open\))?$/i;

/** Read the "## Open questions" section: lines like `- **Q1** (TC-004): question · **Answer:** open`. */
export function parseQuestions(markdown: string, file = ''): OpenQuestion[] {
  const lines = markdown.replace(/\r\n/g, '\n').split('\n');
  const out: OpenQuestion[] = [];
  let inSection = false;
  for (let i = 0; i < lines.length; i++) {
    const h = lines[i].match(/^#{2,3}\s+(.*)$/);
    if (h) {
      inSection = /^open questions/i.test(h[1].trim());
      continue;
    }
    if (!inSection) continue;
    const m = lines[i].match(QUESTION_RE);
    if (!m) continue;
    const rest = m[3];
    const split = rest.split(/\*\*\s*Answer\s*:?\s*\*\*\s*:?/i);
    const text = split[0].replace(/[\s·|]+$/, '').trim();
    const answer = (split[1] ?? '').trim();
    out.push({
      id: m[1].toUpperCase(),
      cases: (m[2] ?? '').split(/[,\s]+/).map((c) => c.trim().toUpperCase()).filter((c) => /^TC-\d{3,}$/.test(c)),
      text,
      answer: OPEN_ANSWERS.test(answer) ? '' : answer,
      open: OPEN_ANSWERS.test(answer),
      file,
      line: i + 1,
    });
  }
  return out;
}

/** Question ids a case refers to with [Q1] markers in its Steps, Expected or Preconditions. */
export function caseQuestionRefs(c: TestCase): string[] {
  const refs = `${c.preconditions} ${c.steps} ${c.expected} ${c.testData}`.match(/\[Q\d+\]/gi) ?? [];
  return [...new Set(refs.map((r) => r.slice(1, -1).toUpperCase()))];
}

/** Check questions against the cases of the same file: ids unique, every [Qn] marker has a question, and back. */
export function lintQuestions(cases: TestCase[], questions: OpenQuestion[]): { errors: string[]; warnings: string[] } {
  const errors: string[] = [];
  const warnings: string[] = [];
  const short = (f: string) => f.split('/').slice(-2).join('/');
  const byFile = new Map<string, { cases: TestCase[]; questions: OpenQuestion[] }>();
  for (const c of cases) {
    if (!byFile.has(c.file)) byFile.set(c.file, { cases: [], questions: [] });
    byFile.get(c.file)!.cases.push(c);
  }
  for (const q of questions) {
    if (!byFile.has(q.file)) byFile.set(q.file, { cases: [], questions: [] });
    byFile.get(q.file)!.questions.push(q);
  }
  for (const [file, { cases: cs, questions: qs }] of byFile) {
    const ids = new Map<string, OpenQuestion>();
    for (const q of qs) {
      if (ids.has(q.id)) errors.push(`${q.id} (${short(file)}:${q.line}): duplicate question id (also at line ${ids.get(q.id)!.line})`);
      ids.set(q.id, q);
      if (!q.text) errors.push(`${q.id} (${short(file)}:${q.line}): question text is empty`);
      const caseIds = new Set(cs.map((c) => c.id));
      for (const tc of q.cases) if (!caseIds.has(tc)) errors.push(`${q.id} (${short(file)}:${q.line}): refers to ${tc}, which is not a case in this file`);
      if (!cs.some((c) => caseQuestionRefs(c).includes(q.id))) warnings.push(`${q.id} (${short(file)}:${q.line}): no case step is marked [${q.id}]`);
    }
    for (const c of cs) for (const ref of caseQuestionRefs(c)) if (!ids.has(ref)) errors.push(`${c.id} (${short(file)}:${c.line}): step is marked [${ref}] but "## Open questions" has no ${ref}`);
  }
  return { errors, warnings };
}

export function loadPlanQuestions(runDir: string): OpenQuestion[] {
  const plan = join(runDir, '01-plan', 'test-plan.md');
  return parseQuestions(readText(plan), plan);
}

export function loadDraftQuestions(runDir: string): OpenQuestion[] {
  return listFiles(join(runDir, '01-plan', 'cases'), (n) => n.endsWith('.md')).flatMap((f) => parseQuestions(readText(f), f));
}

/** Write the human's answer into test-plan.md, in place of "open". */
export function answerQuestion(runDir: string, id: string, words: string, by: string, date: string): OpenQuestion {
  const plan = join(runDir, '01-plan', 'test-plan.md');
  const text = readText(plan);
  const q = parseQuestions(text, plan).find((x) => x.id === id.toUpperCase());
  if (!q) throw new QaError(`No question ${id} under "## Open questions" in 01-plan/test-plan.md`);
  const lines = text.replace(/\r\n/g, '\n').split('\n');
  const line = lines[q.line - 1];
  const answer = `**Answer:** "${words.trim().replace(/\s*\n\s*/g, ' ')}" (${by}, ${date})`;
  const idx = line.search(/\*\*\s*Answer\s*:?\s*\*\*/i);
  lines[q.line - 1] = idx >= 0 ? `${line.slice(0, idx).trimEnd()} ${answer}` : `${line.trimEnd()} · ${answer}`;
  writeText(plan, lines.join('\n'));
  return parseQuestions(lines.join('\n'), plan).find((x) => x.id === q.id)!;
}

export function questionsTable(questions: OpenQuestion[]): string {
  return mdTable(
    ['Question', 'Cases', 'Status', 'Question text', 'Answer'],
    questions.map((q) => [q.id, q.cases.join(', '), q.open ? 'open' : 'answered', q.text, q.answer]),
  );
}
