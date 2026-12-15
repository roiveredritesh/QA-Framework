#!/usr/bin/env node
// qa: the deterministic layer of the QA framework. No LLM inside.
// Agents call it for every fact: state, counts, chunks, results, reports.
import { join } from 'node:path';
import { loadConfig, isTool, resolveMode, type Tool } from './lib/config.ts';
import { lintCases, loadAcs, loadDraftCases, loadPlanCases, writeTraceability } from './lib/cases.ts';
import { isBlocked, loadSetupCheck, recordAgentCheck, runDoctor, saveSetupCheck, type CheckStatus } from './lib/doctor.ts';
import { mergeResults, runChunk, verifyChunk, writeChunks, loadChunks } from './lib/execute.ts';
import { verifyTrace, writeBatches } from './lib/generate.ts';
import { buildReport, checkReport, type ReportData } from './lib/report.ts';
import { checkpoint, initRun, recordGate, statusReport, type GateDecision } from './lib/run.ts';
import { appendLog, assertCanStart, listRuns, readState, resolveRun, setPhase, upsertItem, writeState, PHASES, type Phase, type PhaseStatus, type ItemStatus } from './lib/state.ts';
import { syncAdapters, writeCopilotCliAgents } from './lib/sync.ts';
import { checkModel } from './lib/models.ts';
import { cleanEval, gradeEval, listEvals, loadEval, prepareEval, runEval, summarizeEvals } from './lib/evals.ts';
import { parseSteps, snapshot } from './lib/snapshot.ts';
import { QaError, ROOT, nowIso, parseArgs, readJson, readText } from './lib/util.ts';

const HELP = `qa: deterministic helper for the QA framework. Usage: npm run qa -- <command> [options]

Setup
  doctor --tool <claude-code|cursor|copilot> [--scope web|api|both] [--jira] [--explore] [--offline]
                                   Check prerequisites; writes qa-runs/setup-check.md. Exit 3 if blocked.
  setup-record "<check>" <pass|fail|warn|skip> "<detail>" [--blocking]
                                   Add a check the agent did itself (e.g. Atlassian MCP token).
  sync [--check]                   Generate tool adapters from framework/ (same as npm run sync).
  model-check <id> [--agent a] [--record]
                                     Does a self-reported model id match the agent's tier? --record adds it to setup-check.
  sync --copilot-cli <dir>         Write CLI-flavoured Copilot agents (single model id) to <dir>, e.g. ~/.copilot/agents.
  config                           Print the effective framework config and orchestration mode.

Runs and state (all take --run <id>; default: QA_RUN or the latest open run)
  init --source <jira:KEY|file:path|url:URL|paste> --scope <web|api|both> --tool <tool> [--title "..."]
  runs                             List runs.
  status                           Phase, gates, progress and next action.
  state [get <key>]                Print state front matter (JSON) or one key.
  state set <key>=<json-or-text> ...
  phase <phase> <status>           Set phase status (in_progress is refused while the previous gate is closed).
  gate-check <phase>               Exit 3 unless the previous gate is approved.
  item <id> <status> [--phase p] [--note "..."] [--model <id> [--agent name]]
                                     Upsert a work item (pending|in_progress|done|failed|rework). --model records the
                                     model the worker reported and flags a tier mismatch (default tier: haiku).
  log "<who>" "<message>"          Append to the state log.
  gate <phase> <approve|changes|stop> --words "<user's exact words>" [--by "<name>"]
  checkpoint                       Rewrite handoff.md (the resume capsule).

Plan
  lint-cases [--drafts] [--write] [--area <area-id>] [--acs AC1,AC2]
                                   Validate cases (test-plan.md, or 01-plan/cases/*.md with --drafts);
                                   --write also writes 01-plan/traceability.md. --area/--acs check one
                                   drafter's file against only its own ACs.
  snapshot <name> <step>... [--base-url URL]
                                   Headless read-only page snapshot (test ids, headings, ARIA) into
                                   01-plan/exploration/<name>.snapshot.md. Steps: goto:/path click:<test-id>
                                   fill:<test-id>=text press:<test-id>=Enter snap:<label>. Use when no
                                   Playwright MCP is available (e.g. in CI).
Generate
  batches [--force]                Split approved cases into writer batches.
  verify-trace                     Every approved case maps to exactly one test (playwright --list).
Execute
  chunk [--force] [--max N]        Split the suite into chunks.
  run-chunk <id>                   Run one chunk; writes its factual result file.
  verify-chunk <id>                Check a chunk file against its JSON and its triage.
  merge                            Merge chunk results; verify totals; write 03-execute/results.md.
Report
  report [--check]                 Build 04-report/playwright-report and summary.html (+ review checks).
Evals (see evals/README.md)
  eval list                        List eval cases.
  eval prepare <id> [--trial N] [--tool T]   Build the sandbox run and print the agent's task.
  eval grade <id> [--trial N] [--tool T] [--reply file]   Grade the agent's work; writes evals/results/.
  eval clean <id> [--trial N]      Remove the sandbox run and its specs.
  eval run <id|all|a,b> --tool T [--trials N]   Prepare, run the tool's headless CLI (evals.runners), grade, clean.
  eval summary                     Write evals/results/summary.md from every graded trial.
`;

function out(v: unknown): void {
  console.log(typeof v === 'string' ? v : JSON.stringify(v, null, 2));
}

function str(v: unknown, name: string): string {
  if (typeof v !== 'string' || !v) throw new QaError(`Missing ${name}`);
  return v;
}

async function main(argv: string[]): Promise<number> {
  const args = parseArgs(argv);
  const [cmd, ...pos] = args._;
  // `--run <id>` everywhere; `status <id>` also works, as people and agents type it that way.
  const run = () => resolveRun(typeof args.run === 'string' ? args.run : cmd === 'status' && pos[0] ? pos[0] : undefined);
  switch (cmd) {
    case undefined:
    case 'help':
    case '--help':
      out(HELP);
      return 0;

    case 'doctor': {
      const tool = str(args.tool, '--tool');
      if (!isTool(tool)) throw new QaError('--tool must be claude-code, cursor or copilot');
      const scope = (typeof args.scope === 'string' ? args.scope : 'both') as 'web' | 'api' | 'both';
      const prev = loadSetupCheck();
      const checks = await runDoctor({ tool, scope, jira: !!args.jira, explore: !!args.explore, offline: !!args.offline });
      const agentChecks = prev && prev.tool === tool ? prev.checks.filter((c) => c.by === 'agent') : [];
      const sc = { updated: nowIso(), tool, scope, checks: [...checks, ...agentChecks] };
      out(saveSetupCheck(sc));
      return isBlocked(sc) ? 3 : 0;
    }
    case 'setup-record': {
      const [name, status, detail] = pos;
      if (!name || !['pass', 'fail', 'warn', 'skip'].includes(status)) throw new QaError('Usage: setup-record "<check>" <pass|fail|warn|skip> "<detail>" [--blocking]');
      const sc = recordAgentCheck(name, status as CheckStatus, detail ?? '', !!args.blocking);
      out(`Recorded. Setup is ${isBlocked(sc) ? 'BLOCKED' : 'READY'}.`);
      return isBlocked(sc) ? 3 : 0;
    }
    case 'model-check': {
      const reported = str(pos[0], 'model id');
      const agent = typeof args.agent === 'string' ? args.agent : undefined;
      const { check, expected } = checkModel(reported, agent);
      const detail = `${agent ?? 'worker'} reported "${reported}", expects ${expected}: ${check}`;
      if (args.record) recordAgentCheck(`Workers run on ${expected === 'haiku' ? 'Haiku' : expected}`, check === 'ok' ? 'pass' : 'warn', detail, false);
      out(detail);
      return check === 'ok' ? 0 : 1;
    }
    case 'sync': {
      if (typeof args['copilot-cli'] === 'string') {
        const files = writeCopilotCliAgents(args['copilot-cli']);
        out(`Wrote ${files.length} Copilot CLI agents to ${args['copilot-cli']}`);
        return 0;
      }
      const res = syncAdapters({ check: !!args.check });
      if (args.check) {
        out(res.stale.length ? `Out of date (run npm run sync):\n  ${res.stale.join('\n  ')}` : 'Adapters up to date.');
        return res.stale.length ? 1 : 0;
      }
      out(`${res.written.length} written, ${res.removed.length} removed.`);
      return 0;
    }
    case 'config': {
      const config = loadConfig();
      const tool = typeof args.tool === 'string' && isTool(args.tool) ? (args.tool as Tool) : undefined;
      out({ ...config, resolvedMode: tool ? resolveMode(tool, config) : undefined });
      return 0;
    }

    case 'init': {
      const sc = loadSetupCheck();
      if (!args.force && sc && isBlocked(sc)) throw new QaError('Setup check is BLOCKED (qa-runs/setup-check.md). Fix it or rerun `qa doctor`; pass --force to override.', 3);
      const dir = initRun({ source: str(args.source, '--source'), scope: str(args.scope, '--scope'), tool: str(args.tool, '--tool'), title: typeof args.title === 'string' ? args.title : undefined, id: typeof args.id === 'string' ? args.id : undefined });
      out(`Created ${dir.replace(ROOT + '/', '')}\n\n${statusReport(dir)}`);
      return 0;
    }
    case 'runs': {
      const runs = listRuns();
      out(runs.length ? runs.map((r) => `${r.id}\t${r.state.phase}/${r.state.phase_status}\t${r.state.title}`).join('\n') : 'No runs.');
      return 0;
    }
    case 'status':
      out(statusReport(run()));
      return 0;
    case 'state': {
      const dir = run();
      if (pos[0] === 'set') {
        const state = readState(dir);
        for (const kv of pos.slice(1)) {
          const eq = kv.indexOf('=');
          if (eq < 1) throw new QaError(`Bad assignment "${kv}"`);
          const key = kv.slice(0, eq);
          if (['run_id', 'work_items', 'gates', 'created'].includes(key)) throw new QaError(`"${key}" is managed by other commands`);
          const raw = kv.slice(eq + 1);
          try {
            state[key] = JSON.parse(raw);
          } catch {
            state[key] = raw;
          }
        }
        writeState(dir, state);
        out('ok');
        return 0;
      }
      const state = readState(dir);
      out(pos[0] === 'get' ? (state as Record<string, unknown>)[str(pos[1], 'key')] ?? null : state);
      return 0;
    }
    case 'phase': {
      const dir = run();
      const state = setPhase(dir, str(pos[0], 'phase') as Phase, str(pos[1], 'status') as PhaseStatus);
      appendLog(dir, 'phase', `${state.phase} → ${state.phase_status}`);
      checkpoint(dir);
      out(`${state.phase}: ${state.phase_status}`);
      return 0;
    }
    case 'gate-check': {
      const phase = str(pos[0], 'phase') as Phase;
      if (!PHASES.includes(phase)) throw new QaError(`Unknown phase ${phase}`);
      assertCanStart(readState(run()), phase);
      out(`ok: ${phase} may start`);
      return 0;
    }
    case 'item': {
      const dir = run();
      const extra: Record<string, unknown> = {};
      if (typeof args.model === 'string') {
        const agent = typeof args.agent === 'string' ? args.agent : undefined;
        const { check, expected } = checkModel(args.model, agent);
        Object.assign(extra, { model: args.model, model_check: check, ...(agent ? { agent } : {}) });
        if (check !== 'ok') appendLog(dir, 'qa', `model ${check}: item ${str(pos[0], 'item id')} reported "${args.model}", expected ${expected}`);
      }
      const item = upsertItem(dir, { id: str(pos[0], 'item id'), status: str(pos[1], 'status') as ItemStatus, ...(typeof args.phase === 'string' ? { phase: args.phase as Phase } : {}), ...(typeof args.note === 'string' ? { note: args.note } : {}), ...extra });
      checkpoint(dir);
      out(item);
      return 0;
    }
    case 'log':
      appendLog(run(), str(pos[0], 'who'), str(pos[1], 'message'));
      out('ok');
      return 0;
    case 'gate': {
      const decision = str(pos[1], 'decision') as GateDecision;
      if (!['approve', 'changes', 'stop'].includes(decision)) throw new QaError('Decision must be approve, changes or stop');
      const state = recordGate(run(), str(pos[0], 'phase') as Phase, decision, str(args.words, '--words'), typeof args.by === 'string' ? args.by : 'user');
      out(`Gate ${pos[0]}: ${state.gates[pos[0] as Phase]}. ${state.phase === 'done' ? 'Run complete.' : ''}`);
      return 0;
    }
    case 'checkpoint':
      out(checkpoint(run()));
      return 0;

    case 'lint-cases': {
      const dir = run();
      const state = readState(dir);
      let cases = args.drafts ? loadDraftCases(dir) : loadPlanCases(dir);
      let acs = loadAcs(dir);
      // --area area-1: check one drafter's file against only the ACs it was given (--acs AC1,AC2).
      if (typeof args.area === 'string') cases = cases.filter((c) => c.file?.includes(`${args.area}.md`));
      if (typeof args.acs === 'string') {
        const only = new Set(args.acs.split(',').map((a) => a.trim()));
        acs = acs.filter((a) => only.has(a.id));
      }
      const res = lintCases(cases, acs, state.scope);
      if (args.write && !res.errors.length) writeTraceability(dir, res.cases, res.acs);
      out(`${res.cases.length} cases, ${res.acs.length} ACs: ${res.errors.length} errors, ${res.warnings.length} warnings${args.write && !res.errors.length ? ' · wrote 01-plan/traceability.md' : ''}`);
      for (const e of res.errors) out(`ERROR ${e}`);
      for (const w of res.warnings) out(`WARN  ${w}`);
      return res.errors.length ? 1 : 0;
    }
    case 'snapshot': {
      const dir = run();
      const [name, ...stepSpecs] = pos;
      if (!name || !stepSpecs.length) throw new QaError('Usage: snapshot <name> <step>...');
      const base = typeof args['base-url'] === 'string' ? args['base-url'] : process.env.BASE_URL;
      if (!base) throw new QaError('Set BASE_URL or pass --base-url');
      const file = await snapshot(dir, name, base, parseSteps(stepSpecs));
      out(`wrote ${file.replace(ROOT + '/', '')}`);
      return 0;
    }
    case 'batches': {
      const dir = run();
      assertCanStart(readState(dir), 'generate');
      const b = writeBatches(dir, !!args.force);
      checkpoint(dir);
      out(`${b.length} batches written to 02-generate/batches.md`);
      return 0;
    }
    case 'verify-trace': {
      const res = verifyTrace(run());
      out(`${res.errors.length ? 'FAIL' : 'PASS'}: ${res.rows.length} cases, ${res.errors.length} errors, ${res.warnings.length} warnings (02-generate/trace-check.md)`);
      for (const e of res.errors) out(`ERROR ${e}`);
      return res.errors.length ? 1 : 0;
    }
    case 'chunk': {
      const dir = run();
      assertCanStart(readState(dir), 'execute');
      const chunks = writeChunks(dir, { force: !!args.force, max: typeof args.max === 'string' ? Number(args.max) : undefined });
      checkpoint(dir);
      out(`${chunks.length} chunks: ${chunks.map((c) => `${c.id} (${c.project}, ${c.tests.length})`).join(', ')}`);
      return 0;
    }
    case 'run-chunk': {
      const dir = run();
      const id = str(pos[0], 'chunk id');
      const res = runChunk(dir, id);
      checkpoint(dir);
      const c = res.counts;
      out(`${id}: ${c.tests} tests · ${c.passed} passed · ${c.failed} failed · ${c.flaky} flaky · ${c.skipped} skipped → ${res.file.replace(ROOT + '/', '')}${c.failed + c.flaky ? '\nAdd triage for each failure in the Triage section, then run verify-chunk.' : ''}`);
      return 0;
    }
    case 'verify-chunk': {
      const dir = run();
      const ids = pos[0] === 'all' || !pos[0] ? loadChunks(dir).map((c) => c.id) : [pos[0]];
      const problems = ids.flatMap((id) => verifyChunk(dir, id));
      checkpoint(dir);
      out(problems.length ? problems.map((p) => `FAIL ${p}`).join('\n') : `ok: ${ids.join(', ')} verified`);
      return problems.length ? 1 : 0;
    }
    case 'merge': {
      const dir = run();
      const res = mergeResults(dir);
      checkpoint(dir);
      if (res.problems.length) {
        out(res.problems.map((p) => `FAIL ${p}`).join('\n'));
        return 1;
      }
      const t = res.totals;
      out(`Merged: ${t.tests} tests · ${t.passed} passed · ${t.failed} failed · ${t.flaky} flaky · ${t.skipped} skipped (03-execute/results.md)`);
      return 0;
    }
    case 'report': {
      const dir = run();
      if (args.check) {
        const data = readJson<ReportData>(join(dir, '04-report', 'report-data.json'));
        const problems = checkReport(dir, data);
        out(problems.length ? problems.map((p) => `FAIL ${p}`).join('\n') : 'ok: report checks passed');
        return problems.length ? 1 : 0;
      }
      const { data, problems } = buildReport(dir, { skipHtml: !!args['skip-html'] });
      checkpoint(dir);
      out(`Built 04-report/summary.html and 04-report/playwright-report (${data.totals.tests} tests, ${data.totals.passRate ?? '—'}% pass).${problems.length ? `\nOpen review items:\n${problems.map((p) => `  - ${p}`).join('\n')}` : '\nReport checks passed.'}`);
      return 0;
    }
    case 'eval': {
      const [sub, id] = pos;
      const trial = typeof args.trial === 'string' ? Number(args.trial) : 1;
      const tool = typeof args.tool === 'string' ? args.tool : 'claude-code';
      if (sub === 'list') {
        out(listEvals().map((e) => `${e.id.padEnd(26)} ${e.agent.padEnd(26)} ${e.covers}`).join('\n'));
        return 0;
      }
      if (sub === 'summary') {
        out(summarizeEvals());
        return 0;
      }
      if (!id) throw new QaError('Usage: eval <list|prepare|grade|clean|summary|run> <eval-id|all> [--trial N] [--trials N] [--tool T] [--reply file]');
      if (sub === 'run') {
        const ids = id === 'all' ? listEvals().map((e) => e.id) : id.split(',');
        const trials = typeof args.trials === 'string' ? Number(args.trials) : 1;
        let failed = 0;
        for (const evId of ids) {
          for (let t = 1; t <= trials; t++) {
            const r = runEval(evId, t, tool);
            if (!r.pass) failed++;
            out(`${r.pass ? 'PASS' : 'FAIL'} ${evId} t${t} (${tool})${r.pass ? '' : `: ${r.results.filter((x) => !x.pass).map((x) => `${x.name}: ${x.detail}`).join('; ')}`}`);
          }
        }
        out(`\n${ids.length * trials - failed}/${ids.length * trials} trials passed. Run \`npm run qa -- eval summary\` for the table.`);
        return failed ? 1 : 0;
      }
      if (sub === 'prepare') {
        const { runId, prompt } = prepareEval(id, trial, tool);
        out(`${runId ? `Prepared run ${runId}.` : 'No run prepared (the agent creates it).'}\n\nGive the agent \`${loadEval(id).agent}\` this task, save its final reply to a file, then run\n  npm run qa -- eval grade ${id} --trial ${trial} --tool ${tool} --reply <file>\n\n--- task ---\n${prompt}`);
        return 0;
      }
      if (sub === 'grade') {
        const reply = typeof args.reply === 'string' ? readText(args.reply) : '';
        const { pass, results, file } = gradeEval(id, trial, reply, tool);
        out(`${results.map((r) => `${r.pass ? 'PASS' : 'FAIL'} ${r.name}: ${r.detail}`).join('\n')}\n\n${pass ? 'EVAL PASSED' : 'EVAL FAILED'} (${file.replace(ROOT + '/', '')})`);
        return pass ? 0 : 1;
      }
      if (sub === 'clean') {
        cleanEval(id, trial);
        out(`Removed the sandbox for ${id} trial ${trial}.`);
        return 0;
      }
      throw new QaError(`Unknown eval command "${sub}"`);
    }
    default:
      throw new QaError(`Unknown command "${cmd}". Run: npm run qa -- help`);
  }
}

main(process.argv.slice(2)).then(
  (code) => process.exit(code),
  (e: unknown) => {
    if (e instanceof QaError) {
      console.error(`qa: ${e.message}`);
      process.exit(e.exitCode);
    }
    console.error(e);
    process.exit(1);
  },
);
