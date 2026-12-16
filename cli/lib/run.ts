import { existsSync, copyFileSync } from 'node:fs';
import { join, basename } from 'node:path';
import { loadConfig, resolveMode, isTool, type Tool } from './config.ts';
import { newState, readState, writeState, runDir, appendLog, PHASES, nextPhase, readStateBody, type Phase, type RunState, type WorkItem } from './state.ts';
import { QaError, ROOT, ensureDir, mdTable, nowIso, readText, slug, writeText } from './util.ts';
import { parseFrontMatter } from './frontmatter.ts';
import { loadPlanQuestions } from './cases.ts';
import { profilePath } from './profile.ts';

export interface InitOptions {
  source: string; // jira:KEY | file:path | paste | url:https://...
  scope: string;
  tool: string;
  title?: string;
  id?: string;
}

export function parseSource(source: string): RunState['source'] {
  const m = source.match(/^(jira|file|paste|url)(?::(.+))?$/);
  if (!m) throw new QaError('--source must be jira:<KEY>, file:<path>, url:<https://...> or paste');
  const type = m[1] as RunState['source']['type'];
  if (type !== 'paste' && !m[2]) throw new QaError(`--source ${type} needs a value, e.g. ${type}:...`);
  return { type, ref: m[2] ?? 'pasted' };
}

export function initRun(opts: InitOptions, root = ROOT): string {
  if (!['web', 'api', 'both'].includes(opts.scope)) throw new QaError('--scope must be web, api or both (always ask the user; never assume)');
  if (!isTool(opts.tool)) throw new QaError('--tool must be claude-code, cursor or copilot');
  const source = parseSource(opts.source);
  const date = nowIso().slice(0, 10);
  const refSlug = source.type === 'jira' ? source.ref.toUpperCase() : source.type === 'file' ? slug(basename(source.ref).replace(/\.[^.]+$/, '')) : source.type === 'url' ? slug(new URL(source.ref).hostname) : 'pasted';
  let runId = opts.id || `${date}-${refSlug}`;
  if (!opts.id) {
    let n = 2;
    while (existsSync(runDir(runId, root))) runId = `${date}-${refSlug}-${n++}`;
  } else if (existsSync(runDir(runId, root))) throw new QaError(`Run ${runId} already exists`);

  const tool = opts.tool as Tool;
  const { mode, reason } = resolveMode(tool, loadConfig(root), process.env, root);
  const dir = runDir(runId, root);
  for (const sub of ['00-source', '01-plan/cases', '01-plan/exploration', '02-generate/batches', '03-execute/chunks', '03-execute/raw', '04-report/narrative']) ensureDir(join(dir, sub));

  const title = opts.title || (source.type === 'jira' ? source.ref : runId);
  const state = newState({ runId, title, tool, mode, source, scope: opts.scope as RunState['scope'] });
  // Specs for this run live under tests/specs/<ui|api>/<slug>/, so case ids only need to be unique per ticket.
  state.slug = refSlug.toLowerCase();
  writeState(dir, state, '## Log\n');
  appendLog(dir, 'qa init', `run created (tool ${tool}, mode ${mode}: ${reason})`);

  if (source.type === 'file') {
    const src = join(root, source.ref);
    if (!existsSync(src)) throw new QaError(`Source file not found: ${source.ref}`);
    copyFileSync(src, join(dir, '00-source', basename(src)));
  }

  writeText(
    join(dir, '00-intake.md'),
    `# Intake: ${title}

- **Run:** ${runId}
- **Source:** ${source.type} ${source.ref}${source.type === 'file' ? ` (copied to \`00-source/${basename(source.ref)}\`)` : ''}
- **Scope:** ${opts.scope}
- **Tool / orchestration:** ${tool} / ${mode}

## Requirement summary

<!-- 2 to 5 lines in your own words. -->

## Acceptance criteria

<!-- One per line, exactly: - **AC1:** text. Copy them from the source; number them if the source does not. -->

## Environment

- **Base URL:**
- **API URL:**
- **Auth / test account:** (names of .env variables only, never values)
- **Browsers:**
- **Test data constraints:**
- **Off-limits areas:** (for example payments, deletes)
- **URL exploration approved:** no

## Notes and assumptions

`,
  );
  writeText(join(dir, 'decisions.md'), `# Decisions\n\nEvery gate decision, with the approver's own words.\n\n`);
  checkpoint(dir);
  return dir;
}

const SUMMARY_FILE: Record<Phase, string> = {
  intake: '00-intake.md',
  plan: '01-plan/summary.md',
  generate: '02-generate/summary.md',
  execute: '03-execute/summary.md',
  report: '04-report/summary.md',
};

export function phaseSummaryPath(phase: Phase): string {
  return SUMMARY_FILE[phase];
}

export const PHASE_SKILL: Record<Phase, string> = {
  intake: 'qa-start',
  plan: 'qa-plan',
  generate: 'qa-generate',
  execute: 'qa-execute',
  report: 'qa-report',
};

export function nextAction(state: RunState): string {
  if (state.phase === 'done') return 'Run is complete. Nothing to do.';
  const phase = state.phase;
  const pending = state.work_items.filter((w) => w.phase === phase && w.status !== 'done');
  switch (state.phase_status) {
    case 'awaiting_approval':
      return `Present gate "${phase}": read ${SUMMARY_FILE[phase]}, post the summary and ask approve / request changes / stop. Then run \`npm run qa -- gate ${phase} <approve|changes|stop> --words "<their words>"\`.`;
    case 'approved': {
      const next = nextPhase(phase);
      return next === 'done' ? 'All gates approved. Run is complete.' : `Start phase "${next}" with skill ${PHASE_SKILL[next]}.`;
    }
    case 'changes_requested':
      return `Re-run phase "${phase}" with skill ${PHASE_SKILL[phase]}, using the requested changes in decisions.md. Redo only the affected work items.`;
    case 'stopped':
      return 'Run was stopped by the user. Ask before doing anything else.';
    case 'failed':
      return `Phase "${phase}" failed. Read the log in state.md, fix the cause, then re-run skill ${PHASE_SKILL[phase]}.`;
    default:
      return pending.length
        ? `Continue phase "${phase}" with skill ${PHASE_SKILL[phase]}. Work items not done: ${pending.map((w) => `${w.id} (${w.status})`).join(', ')}. Treat in_progress items as not done and redo them.`
        : `Continue phase "${phase}" with skill ${PHASE_SKILL[phase]}: finish the review and summary, then set the phase to awaiting_approval.`;
  }
}

/** Write handoff.md: the short resume capsule. */
export function checkpoint(dir: string): string {
  const state = readState(dir);
  const log = readStateBody(dir).split('\n').filter((l) => l.startsWith('- ')).slice(-10);
  const items = state.work_items.filter((w) => w.phase === state.phase);
  const done = state.phase === 'done';
  const content = `# Handoff: ${state.run_id}

Written by \`qa checkpoint\` at ${nowIso()}. Read this and \`state.md\` only; then do the next action.

- **Title:** ${state.title}
- **Source:** ${state.source.type} ${state.source.ref} · **Scope:** ${state.scope}
- **Tool / orchestration:** ${state.tool} / ${state.mode}
- **Phase:** ${state.phase} (${state.phase_status})
- **App profile:** ${state.app ? `\`${profilePath(String(state.app), undefined, true)}\`` : '(none yet: \`npm run qa -- profile init --app <slug>\`)'}

## Next action

${nextAction(state)}

## Gates

${mdTable(['Phase', 'Gate', 'Summary file'], PHASES.map((p) => [p, state.gates[p], SUMMARY_FILE[p]]))}

## Work items in this phase

${done ? 'None.' : items.length ? mdTable(['Item', 'Status', 'Model', 'Note'], items.map((w) => [w.id, w.status, modelCell(w), w.note ?? ''])) : 'None registered yet.'}
${modelWarnings(state).length ? `\n## Model warnings\n\n${modelWarnings(state).map((m) => `- ${m}`).join('\n')}\n` : ''}
## Last log lines

${log.join('\n') || '(none)'}
`;
  writeText(join(dir, 'handoff.md'), content);
  return content;
}

function modelCell(w: WorkItem): string {
  if (typeof w.model !== 'string') return '';
  return w.model_check === 'ok' ? w.model : `${w.model} (${String(w.model_check)})`;
}

/** Work items whose worker reported a model outside its tier, or no model at all. */
export function modelWarnings(state: RunState): string[] {
  return state.work_items
    .filter((w) => w.model_check === 'mismatch' || w.model_check === 'unverified')
    .map((w) => `${w.phase}/${w.id}: worker reported "${String(w.model)}" (${String(w.model_check)}). See docs/TOOL-CHECKS.md, "Worker model".`);
}

export type GateDecision = 'approve' | 'changes' | 'stop';

/** Record a human gate decision verbatim and move the run on. */
export function recordGate(dir: string, phase: Phase, decision: GateDecision, words: string, by: string): RunState {
  const state = readState(dir);
  if (!PHASES.includes(phase)) throw new QaError(`Unknown phase ${phase}`);
  if (!words.trim()) throw new QaError('--words is required: paste the approver\'s exact words');
  if (state.phase !== phase) throw new QaError(`Run is in phase "${state.phase}", not "${phase}"`);
  if (state.phase_status !== 'awaiting_approval') throw new QaError(`Phase "${phase}" is "${state.phase_status}", not awaiting_approval. Finish the phase summary first.`, 3);
  if (phase === 'plan' && decision === 'approve') {
    // Flag it, don't guess: the plan cannot be approved while a question the drafters raised is unanswered.
    const open = loadPlanQuestions(dir).filter((q) => q.open);
    if (open.length) throw new QaError(`The plan has ${open.length} open question(s): ${open.map((q) => `${q.id} (${q.cases.join(', ') || 'no case'}): ${q.text}`).join(' | ')}. Ask the user, record each answer with \`npm run qa -- answer <Qn> --words "<their words>"\`, then record the gate. If an answer changes or drops cases, record \`changes\` instead.`, 3);
  }
  const map = { approve: 'approved', changes: 'changes_requested', stop: 'stopped' } as const;
  state.gates[phase] = map[decision];
  state.phase_status = map[decision];
  if (decision === 'approve' && phase === 'report') state.phase = 'done';
  writeState(dir, state);
  const decisions = readText(join(dir, 'decisions.md')) || '# Decisions\n\n';
  writeText(join(dir, 'decisions.md'), `${decisions.trimEnd()}\n\n## ${nowIso()} · gate ${phase}: ${map[decision]}\n\n- **By:** ${by}\n- **Words:** ${words.trim().replace(/\n/g, '\n  ')}\n`);
  appendLog(dir, 'gate', `${phase} ${map[decision]} by ${by}`);
  checkpoint(dir);
  return readState(dir);
}

export function statusReport(dir: string): string {
  const state = readState(dir);
  const counts = (phase: Phase) => {
    const items = state.work_items.filter((w) => w.phase === phase);
    return items.length ? `${items.filter((w) => w.status === 'done').length}/${items.length} items done` : '';
  };
  return `Run ${state.run_id} · ${state.title}
Source: ${state.source.type} ${state.source.ref} · scope ${state.scope} · ${state.tool}/${state.mode}
Phase: ${state.phase} (${state.phase_status})

${mdTable(['Phase', 'Gate', 'Progress'], PHASES.map((p) => [p, state.gates[p], counts(p)]))}

Next: ${nextAction(state)}${modelWarnings(state).length ? `\n\nModel warnings:\n${modelWarnings(state).map((m) => `  - ${m}`).join('\n')}` : ''}`;
}

export function readFrontMatterFile(path: string): Record<string, unknown> {
  return parseFrontMatter(readText(path)).data;
}
