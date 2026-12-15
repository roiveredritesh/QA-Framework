#!/usr/bin/env node
// M0 spike: check a run folder and print a results row for docs/spike/M0-results.md.
// Usage: node spike/check.mjs spike-runs/<run>
// Facts come from files, not from what an agent said in chat.
import { readFileSync, existsSync, readdirSync } from 'node:fs';
import { join, basename } from 'node:path';

const run = process.argv[2];
if (!run || !existsSync(run)) { console.error('Usage: node spike/check.mjs spike-runs/<run>'); process.exit(2); }

const frontMatter = (text) => {
  const m = text.match(/^---\n([\s\S]*?)\n---/);
  const out = {};
  if (!m) return out;
  for (const line of m[1].split('\n')) {
    const kv = line.match(/^([A-Za-z_]+):\s*(.*?)\s*(#.*)?$/);
    if (kv) out[kv[1]] = kv[2];
  }
  return out;
};
const read = (p) => (existsSync(p) ? readFileSync(p, 'utf8').replace(/\r\n/g, '\n') : '');

const checks = [];
const ok = (name, pass, detail = '') => checks.push({ name, pass, detail });

const stateText = read(join(run, 'state.md'));
const state = frontMatter(stateText);
ok('state.md exists with front matter', !!state.run_id, state.run_id || 'missing');

const phaseLine = stateText.match(/qa-spike-phase: started \(self_reported_model: ([^)]*)\)/);
const nestingFailed = /nesting:\s*failed/.test(stateText);
if (state.mode !== 'flat') ok('phase agent ran (nested mode)', !!phaseLine && !nestingFailed, nestingFailed ? 'nesting: failed' : phaseLine ? '' : 'no start line in log');

const workDir = join(run, 'work');
const workFiles = existsSync(workDir) ? readdirSync(workDir).filter((f) => f.endsWith('.md')) : [];
const workers = workFiles.map((f) => {
  const text = read(join(workDir, f));
  return { file: f, fm: frontMatter(text), cases: (text.match(/^\|\s*TC-[\w-]+\s*\|/gm) || []).map((r) => r.replace(/[|\s]/g, '')) };
});
ok('one worker file per work item (2)', workers.length === 2, workFiles.join(', '));
for (const w of workers) {
  const need = ['role', 'agent', 'tool', 'self_reported_model', 'parent', 'work_item'];
  const missing = need.filter((k) => !w.fm[k]);
  ok(`${w.file}: front matter complete`, missing.length === 0, missing.length ? 'missing ' + missing.join(', ') : '');
  ok(`${w.file}: >= 4 cases (2 ACs x 2)`, w.cases.length >= 4, `${w.cases.length} cases`);
  const expectedParent = state.mode === 'flat' ? 'coordinator' : 'qa-spike-phase';
  ok(`${w.file}: parent is ${expectedParent}`, (w.fm.parent || '').includes(expectedParent), w.fm.parent || '');
}
const allIds = workers.flatMap((w) => w.cases);
ok('case ids unique across run', new Set(allIds).size === allIds.length, `${allIds.length} ids`);
ok('review.md written', !!read(join(run, 'review.md')));
ok('summary.md written', !!read(join(run, 'summary.md')));
ok('gate recorded in decisions.md', !!read(join(run, 'decisions.md')).trim(), state.phase_status || '');

// Only the first token counts, so a note such as "(Sonnet not selectable)" does not match.
const first = (m) => (m || '').trim().split(/[\s(,]/)[0];
const isHaiku = (m) => /haiku/i.test(first(m));
const isSonnet = (m) => /sonnet/i.test(first(m));

console.log(`# Spike check: ${basename(run)}\n`);
console.log('| Check | Result | Detail |\n|---|---|---|');
for (const c of checks) console.log(`| ${c.name} | ${c.pass ? 'PASS' : 'FAIL'} | ${c.detail} |`);

console.log('\n## Self-reported models (what each agent said it ran on; confirm in the tool UI)\n');
console.log('| Role | Self-reported model | Matches tier? |\n|---|---|---|');
console.log(`| coordinator | ${state.coordinator_self_reported_model || 'n/a'} | ${isSonnet(state.coordinator_self_reported_model) ? 'yes (Sonnet)' : 'check'} |`);
if (state.mode !== 'flat') console.log(`| qa-spike-phase | ${phaseLine ? phaseLine[1] : 'n/a'} | ${isSonnet(phaseLine?.[1]) ? 'yes (Sonnet)' : 'check'} |`);
for (const w of workers) console.log(`| worker ${w.fm.work_item || w.file} | ${w.fm.self_reported_model || 'n/a'} | ${isHaiku(w.fm.self_reported_model) ? 'yes (Haiku)' : 'check'} |`);

console.log(`\nAtlassian MCP probe: ${state.atlassian_mcp || 'n/a'}`);
const failed = checks.filter((c) => !c.pass).length;
console.log(`\n${failed ? `${failed} check(s) FAILED` : 'All checks passed'}.`);
process.exit(failed ? 1 : 0);
