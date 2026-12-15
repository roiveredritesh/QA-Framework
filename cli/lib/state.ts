import { existsSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { parseFrontMatter, withFrontMatter } from './frontmatter.ts';
import { loadConfig, type Mode, type Tool } from './config.ts';
import { QaError, ROOT, nowIso, readText, writeText } from './util.ts';

export const PHASES = ['intake', 'plan', 'generate', 'execute', 'report'] as const;
export type Phase = (typeof PHASES)[number];
export const PHASE_STATUSES = ['pending', 'in_progress', 'awaiting_approval', 'approved', 'changes_requested', 'stopped', 'failed'] as const;
export type PhaseStatus = (typeof PHASE_STATUSES)[number];
export const ITEM_STATUSES = ['pending', 'in_progress', 'done', 'failed', 'rework'] as const;
export type ItemStatus = (typeof ITEM_STATUSES)[number];
export type GateStatus = 'pending' | 'awaiting_approval' | 'approved' | 'changes_requested' | 'stopped';

export interface WorkItem {
  id: string;
  phase: Phase;
  status: ItemStatus;
  note?: string;
  [key: string]: unknown;
}

export interface RunState {
  run_id: string;
  title: string;
  created: string;
  updated: string;
  tool: Tool;
  mode: Mode;
  source: { type: 'jira' | 'file' | 'paste' | 'url'; ref: string };
  scope: 'web' | 'api' | 'both';
  phase: Phase | 'done';
  phase_status: PhaseStatus;
  gates: Record<Phase, GateStatus>;
  work_items: WorkItem[];
  [key: string]: unknown;
}

export function runsDir(root = ROOT): string {
  return join(root, loadConfig(root).runsDir);
}

export function runDir(runId: string, root = ROOT): string {
  return join(runsDir(root), runId);
}

export function listRuns(root = ROOT): { id: string; state: RunState }[] {
  const dir = runsDir(root);
  if (!existsSync(dir)) return [];
  return readdirSync(dir)
    .filter((d) => existsSync(join(dir, d, 'state.md')))
    .map((id) => ({ id, state: readState(join(dir, id)) }))
    .sort((a, b) => String(b.state.created).localeCompare(String(a.state.created)) || b.id.localeCompare(a.id));
}

/** Resolve the run folder from --run, QA_RUN, or the only run that is not done. */
export function resolveRun(explicit?: string | boolean, root = ROOT): string {
  const id = typeof explicit === 'string' ? explicit : process.env.QA_RUN;
  if (id) {
    const dir = existsSync(id) && existsSync(join(id, 'state.md')) ? id : runDir(id, root);
    if (!existsSync(join(dir, 'state.md'))) throw new QaError(`Run not found: ${id}`);
    return dir;
  }
  const open = listRuns(root).filter((r) => r.state.phase !== 'done' && r.state.phase_status !== 'stopped');
  if (!open.length) throw new QaError('No open run. Start one with `npm run qa -- init`, or pass --run <id>.');
  // Guessing between several open runs once sent a gate decision to the wrong run, so never guess.
  if (open.length > 1) throw new QaError(`Several runs are open (${open.map((r) => r.id).join(', ')}). Pass --run <id> or set QA_RUN.`);
  return runDir(open[0].id, root);
}

/** Folder name under tests/specs/<ui|api>/ that holds this run's specs. */
export function specSlug(state: RunState): string {
  return String(state.slug || state.run_id).toLowerCase();
}

/** Keep only tests that belong to this run (path contains /<slug>/). */
export function ownTests<T extends { file: string }>(state: RunState, tests: T[]): T[] {
  const slug = `/${specSlug(state)}/`;
  return tests.filter((t) => `/${t.file}`.includes(slug));
}

export function readState(dir: string): RunState {
  const text = readText(join(dir, 'state.md'));
  if (!text) throw new QaError(`No state.md in ${dir}`);
  return parseFrontMatter(text).data as unknown as RunState;
}

export function readStateBody(dir: string): string {
  return parseFrontMatter(readText(join(dir, 'state.md'))).body;
}

export function writeState(dir: string, state: RunState, body?: string): void {
  state.updated = nowIso();
  const keep = body ?? readStateBody(dir) ?? '## Log\n';
  writeText(join(dir, 'state.md'), withFrontMatter(state as unknown as Record<string, unknown>, keep || '## Log\n'));
}

export function appendLog(dir: string, who: string, message: string): void {
  const state = readState(dir);
  let body = readStateBody(dir) || '## Log\n';
  if (!body.endsWith('\n')) body += '\n';
  body += `- ${nowIso()} ${who}: ${message.replace(/\s*\n\s*/g, ' ')}\n`;
  writeState(dir, state, body);
}

export function upsertItem(dir: string, item: Partial<WorkItem> & { id: string }): WorkItem {
  const state = readState(dir);
  const existing = state.work_items.find((w) => w.id === item.id);
  let result: WorkItem;
  if (existing) {
    Object.assign(existing, item);
    result = existing;
  } else {
    if (!item.phase) throw new QaError(`New work item ${item.id} needs --phase`);
    result = { status: 'pending', ...item } as WorkItem;
    state.work_items.push(result);
  }
  if (!ITEM_STATUSES.includes(result.status)) throw new QaError(`Bad item status "${result.status}". Use one of: ${ITEM_STATUSES.join(', ')}`);
  writeState(dir, state);
  return result;
}

export function previousPhase(phase: Phase): Phase | null {
  const i = PHASES.indexOf(phase);
  return i > 0 ? PHASES[i - 1] : null;
}

export function nextPhase(phase: Phase): Phase | 'done' {
  const i = PHASES.indexOf(phase);
  return i < PHASES.length - 1 ? PHASES[i + 1] : 'done';
}

/** Hard gate: a phase may start only when the previous phase is approved. */
export function assertCanStart(state: RunState, phase: Phase): void {
  const prev = previousPhase(phase);
  if (prev && state.gates[prev] !== 'approved') {
    throw new QaError(`Gate closed: ${phase} cannot start because the ${prev} gate is "${state.gates[prev]}", not "approved".`, 3);
  }
}

export function setPhase(dir: string, phase: Phase, status: PhaseStatus): RunState {
  const state = readState(dir);
  if (!PHASES.includes(phase)) throw new QaError(`Unknown phase "${phase}". Use one of: ${PHASES.join(', ')}`);
  if (!PHASE_STATUSES.includes(status)) throw new QaError(`Unknown status "${status}". Use one of: ${PHASE_STATUSES.join(', ')}`);
  if (status === 'in_progress') assertCanStart(state, phase);
  state.phase = phase;
  state.phase_status = status;
  if (status === 'awaiting_approval') state.gates[phase] = 'awaiting_approval';
  writeState(dir, state);
  return state;
}

export function newState(input: {
  runId: string;
  title: string;
  tool: Tool;
  mode: Mode;
  source: RunState['source'];
  scope: RunState['scope'];
}): RunState {
  const now = nowIso();
  return {
    run_id: input.runId,
    title: input.title,
    created: now,
    updated: now,
    tool: input.tool,
    mode: input.mode,
    source: input.source,
    scope: input.scope,
    phase: 'intake',
    phase_status: 'in_progress',
    gates: { intake: 'pending', plan: 'pending', generate: 'pending', execute: 'pending', report: 'pending' },
    work_items: [],
  };
}
