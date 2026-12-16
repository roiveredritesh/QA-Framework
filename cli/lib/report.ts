import { existsSync, readFileSync, statSync, rmSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { join, relative } from 'node:path';
import { loadAcs, loadPlanCases, type TestCase } from './cases.ts';
import { loadChunks, chunkFilePath, parseTriage, type TriageEntry } from './execute.ts';
import { flattenResults, runPlaywright, type FlatResult, type PwReport } from './playwright.ts';
import { parseFrontMatter } from './frontmatter.ts';
import { appendLog, readState, type RunState } from './state.ts';
import { QaError, ROOT, escapeHtml, nowIso, readJson, readText, writeJson, writeText } from './util.ts';

export const NARRATIVE_BLOCKS = ['executive-summary', 'risk-assessment', 'next-steps'] as const;

export interface ReportData {
  generated: string;
  run: Pick<RunState, 'run_id' | 'title' | 'source' | 'scope' | 'tool' | 'mode' | 'created'> & { commit: string; baseUrl: string; apiUrl: string };
  totals: { tests: number; passed: number; failed: number; flaky: number; skipped: number; passRate: number | null; durationMs: number };
  acs: { id: string; text: string; cases: string[]; status: 'covered-passing' | 'failing' | 'not-run' | 'no-cases' }[];
  cases: { id: string; title: string; type: string; priority: string; area: string; acs: string[]; outcome: string; projects: string[] }[];
  results: (FlatResult & { triage?: TriageEntry; testUrl: string; screenshot?: string })[];
  breakdown: Record<'byArea' | 'byPriority' | 'byType' | 'byProject', Record<string, { total: number; passed: number; failed: number; flaky: number; skipped: number }>>;
  slowest: { title: string; project: string; durationMs: number; tcIds: string[] }[];
}

function git(args: string[]): string {
  try {
    return execFileSync('git', args, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim();
  } catch {
    return '';
  }
}

function envValue(name: string): string {
  if (process.env[name]) return process.env[name]!;
  const m = readText('.env').match(new RegExp(`^${name}=(.*)$`, 'm'));
  return m ? m[1].trim() : '';
}

function bucket() {
  return { total: 0, passed: 0, failed: 0, flaky: 0, skipped: 0 };
}

function worst(outcomes: string[]): string {
  if (!outcomes.length) return 'not-run';
  for (const o of ['failed', 'flaky', 'skipped']) if (outcomes.includes(o)) return o;
  return 'passed';
}

export function buildReportData(runDir: string, merged: FlatResult[], perChunk: FlatResult[], cases: TestCase[], triage: Map<string, TriageEntry>, state: RunState): ReportData {
  const acs = loadAcs(runDir);
  const attachmentsByKey = new Map(perChunk.map((r) => [`${r.id}|${r.project}`, r.attachments]));
  const results = merged.map((r) => {
    const t = triage.get(`${r.tcIds.join(', ') || r.title} · ${r.project}`);
    const atts = attachmentsByKey.get(`${r.id}|${r.project}`) ?? r.attachments;
    const shot = atts.find((a) => a.contentType.startsWith('image/') && a.path && existsSync(a.path));
    let screenshot: string | undefined;
    if (shot?.path && statSync(shot.path).size <= 400_000) screenshot = `data:${shot.contentType};base64,${readFileSync(shot.path).toString('base64')}`;
    return { ...r, attachments: atts.map((a) => ({ ...a, path: a.path ? relative(join(runDir, '04-report'), a.path).split('\\').join('/') : a.path })), triage: t, testUrl: `playwright-report/index.html#?testId=${encodeURIComponent(r.id)}`, screenshot };
  });
  const byCase = new Map<string, FlatResult[]>();
  for (const r of merged) for (const tc of r.tcIds) {
    if (!byCase.has(tc)) byCase.set(tc, []);
    byCase.get(tc)!.push(r);
  }
  const caseRows = cases.map((c) => {
    const rs = byCase.get(c.id) ?? [];
    return { id: c.id, title: c.title, type: c.type, priority: c.priority, area: c.area, acs: c.acs, outcome: worst(rs.map((r) => r.outcome)), projects: [...new Set(rs.map((r) => r.project))] };
  });
  const breakdown: ReportData['breakdown'] = { byArea: {}, byPriority: {}, byType: {}, byProject: {} };
  const caseById = new Map(cases.map((c) => [c.id, c]));
  for (const r of merged) {
    const c = caseById.get(r.tcIds[0] ?? '');
    const keys: [keyof ReportData['breakdown'], string][] = [['byArea', c?.area || '(untraced)'], ['byPriority', c?.priority || '?'], ['byType', c?.type || '?'], ['byProject', r.project]];
    for (const [dim, key] of keys) {
      const b = (breakdown[dim][key] ??= bucket());
      b.total++;
      b[r.outcome]++;
    }
  }
  const t = { tests: merged.length, passed: 0, failed: 0, flaky: 0, skipped: 0 };
  for (const r of merged) t[r.outcome]++;
  const executed = t.tests - t.skipped;
  return {
    generated: nowIso(),
    run: { run_id: state.run_id, title: state.title, source: state.source, scope: state.scope, tool: state.tool, mode: state.mode, created: state.created, commit: git(['rev-parse', '--short', 'HEAD']) || 'unknown', baseUrl: envValue('BASE_URL'), apiUrl: envValue('API_URL') },
    totals: { ...t, passRate: executed ? Math.round((t.passed / executed) * 1000) / 10 : null, durationMs: merged.reduce((a, r) => a + r.durationMs, 0) },
    acs: acs.map((ac) => {
      const cs = caseRows.filter((c) => c.acs.includes(ac.id));
      const outs = cs.map((c) => c.outcome);
      const status = !cs.length ? 'no-cases' : outs.some((o) => o === 'failed') ? 'failing' : outs.every((o) => o === 'not-run' || o === 'skipped') ? 'not-run' : 'covered-passing';
      return { id: ac.id, text: ac.text, cases: cs.map((c) => c.id), status };
    }),
    cases: caseRows,
    results,
    breakdown,
    slowest: [...merged].sort((a, b) => b.durationMs - a.durationMs).slice(0, 10).map((r) => ({ title: r.title, project: r.project, durationMs: r.durationMs, tcIds: r.tcIds })),
  };
}

// ---------- HTML ----------

function md(text: string): string {
  const blocks = escapeHtml(text.replace(/<!--[\s\S]*?-->/g, '').trim()).split(/\n{2,}/);
  const inline = (s: string) => s.replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>').replace(/`([^`]+)`/g, '<code>$1</code>');
  return blocks
    .map((b) => {
      const lines = b.split('\n');
      if (lines.every((l) => /^\s*[-*]\s+/.test(l))) return `<ul>${lines.map((l) => `<li>${inline(l.replace(/^\s*[-*]\s+/, ''))}</li>`).join('')}</ul>`;
      if (/^#{1,6}\s/.test(lines[0])) return `<h4>${inline(lines[0].replace(/^#+\s*/, ''))}</h4>${lines.length > 1 ? `<p>${inline(lines.slice(1).join(' '))}</p>` : ''}`;
      return `<p>${inline(lines.join(' '))}</p>`;
    })
    .join('\n');
}

const chip = (o: string) => `<span class="chip ${escapeHtml(o)}">${escapeHtml(o.replace(/-/g, ' '))}</span>`;
const secs = (ms: number) => `${(ms / 1000).toFixed(1)}s`;

function breakdownTable(title: string, data: Record<string, ReturnType<typeof bucket>>): string {
  const rows = Object.entries(data).sort(([a], [b]) => a.localeCompare(b));
  if (!rows.length) return '';
  return `<div class="card"><h3>${escapeHtml(title)}</h3><table><thead><tr><th></th><th>Total</th><th>Passed</th><th>Failed</th><th>Flaky</th><th>Skipped</th><th class="barcol"></th></tr></thead><tbody>${rows
    .map(([k, b]) => `<tr><td>${escapeHtml(k)}</td><td>${b.total}</td><td>${b.passed}</td><td>${b.failed}</td><td>${b.flaky}</td><td>${b.skipped}</td><td class="barcol">${bar(b)}</td></tr>`)
    .join('')}</tbody></table></div>`;
}

function bar(b: { total: number; passed: number; failed: number; flaky: number; skipped: number }): string {
  if (!b.total) return '';
  const seg = (n: number, cls: string) => (n ? `<span class="seg ${cls}" style="width:${(n / b.total) * 100}%" title="${cls}: ${n}"></span>` : '');
  return `<div class="bar">${seg(b.passed, 'passed')}${seg(b.flaky, 'flaky')}${seg(b.failed, 'failed')}${seg(b.skipped, 'skipped')}</div>`;
}

export function renderHtml(d: ReportData, narrative: Record<string, string>): string {
  const t = d.totals;
  const failures = d.results.filter((r) => r.outcome === 'failed');
  const flaky = d.results.filter((r) => r.outcome === 'flaky');
  const gaps = d.acs.filter((a) => a.status !== 'covered-passing');
  const resultByCase = new Map<string, typeof d.results>();
  for (const r of d.results) for (const tc of r.tcIds) {
    if (!resultByCase.has(tc)) resultByCase.set(tc, []);
    resultByCase.get(tc)!.push(r);
  }
  const narrativeBlock = (key: string, title: string) =>
    `<section class="card narrative"><h2>${title}</h2>${narrative[key] ? md(narrative[key]) : '<p class="muted">Not written yet.</p>'}</section>`;
  const kpi = (label: string, value: string, cls = '') => `<div class="kpi ${cls}"><div class="v">${escapeHtml(value)}</div><div class="l">${escapeHtml(label)}</div></div>`;
  const triageCounts = failures.concat(flaky).reduce<Record<string, number>>((a, r) => ((a[r.triage?.category || 'untriaged'] = (a[r.triage?.category || 'untriaged'] ?? 0) + 1), a), {});

  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>QA report · ${escapeHtml(d.run.title)}</title>
<style>
:root{--bg:#f6f7f9;--card:#fff;--ink:#1d2330;--muted:#677084;--line:#e3e6ec;--pass:#1f9d55;--fail:#d64545;--flaky:#d9902b;--skip:#8a94a6;--accent:#3b5bdb}
@media (prefers-color-scheme:dark){:root{--bg:#12151b;--card:#1b1f27;--ink:#e6e9ef;--muted:#99a2b3;--line:#2b313c;--accent:#7b93f5}}
*{box-sizing:border-box}body{margin:0;font:14px/1.5 system-ui,-apple-system,Segoe UI,Roboto,sans-serif;background:var(--bg);color:var(--ink)}
header{padding:28px 32px 8px}h1{margin:0 0 4px;font-size:22px}h2{font-size:17px;margin:0 0 12px}h3{font-size:14px;margin:0 0 8px;color:var(--muted);text-transform:uppercase;letter-spacing:.04em}
main{padding:8px 32px 40px;display:grid;gap:16px}.meta{color:var(--muted);display:flex;flex-wrap:wrap;gap:6px 18px}.meta b{color:var(--ink);font-weight:600}
.card{background:var(--card);border:1px solid var(--line);border-radius:10px;padding:18px 20px;overflow-x:auto}
.kpis{display:grid;grid-template-columns:repeat(auto-fit,minmax(120px,1fr));gap:12px}.kpi{background:var(--card);border:1px solid var(--line);border-radius:10px;padding:14px 16px}.kpi .v{font-size:26px;font-weight:650}.kpi .l{color:var(--muted);font-size:12px;text-transform:uppercase;letter-spacing:.04em}
.kpi.pass .v{color:var(--pass)}.kpi.fail .v{color:var(--fail)}.kpi.flaky .v{color:var(--flaky)}.kpi.skip .v{color:var(--skip)}
.grid2{display:grid;grid-template-columns:repeat(auto-fit,minmax(420px,1fr));gap:16px}
table{width:100%;border-collapse:collapse}th,td{text-align:left;padding:7px 8px;border-bottom:1px solid var(--line);vertical-align:top}th{color:var(--muted);font-weight:600;font-size:12px}
.bar{display:flex;height:10px;border-radius:5px;overflow:hidden;background:var(--line);min-width:120px}.seg.passed{background:var(--pass)}.seg.failed{background:var(--fail)}.seg.flaky{background:var(--flaky)}.seg.skipped{background:var(--skip)}
.bigbar .bar{height:16px;border-radius:8px}.barcol{width:30%}
.chip{display:inline-block;padding:1px 8px;border-radius:10px;font-size:12px;font-weight:600;background:var(--line);white-space:nowrap}
.chip.passed,.chip.covered-passing{background:#1f9d5522;color:var(--pass)}.chip.failed,.chip.failing,.chip.product-bug{background:#d6454522;color:var(--fail)}.chip.flaky{background:#d9902b22;color:var(--flaky)}.chip.skipped,.chip.not-run,.chip.no-cases{background:#8a94a622;color:var(--skip)}.chip.test-defect{background:#3b5bdb22;color:var(--accent)}.chip.environment{background:#8a94a633}
.fail-item{border-top:1px solid var(--line);padding:14px 0;display:grid;grid-template-columns:1fr 220px;gap:16px}.fail-item:first-of-type{border-top:0}
.fail-item img{width:220px;border:1px solid var(--line);border-radius:6px}pre{white-space:pre-wrap;background:var(--bg);padding:8px 10px;border-radius:6px;margin:6px 0;font-size:12px}
a{color:var(--accent)}.muted{color:var(--muted)}code{font-size:12px}.narrative p{margin:6px 0}footer{color:var(--muted);padding:0 32px 30px;font-size:12px}
@media (max-width:700px){header,main{padding-left:14px;padding-right:14px}.fail-item{grid-template-columns:1fr}}
</style>
</head>
<body>
<header>
<h1>QA report · ${escapeHtml(d.run.title)}</h1>
<div class="meta"><span>Run <b>${escapeHtml(d.run.run_id)}</b></span><span>Source <b>${escapeHtml(d.run.source.type)} ${escapeHtml(d.run.source.ref)}</b></span><span>Scope <b>${escapeHtml(d.run.scope)}</b></span>${d.run.baseUrl ? `<span>App <b>${escapeHtml(d.run.baseUrl)}</b></span>` : ''}${d.run.apiUrl ? `<span>API <b>${escapeHtml(d.run.apiUrl)}</b></span>` : ''}<span>Commit <b>${escapeHtml(d.run.commit)}</b></span><span>Tool <b>${escapeHtml(d.run.tool)}/${escapeHtml(d.run.mode)}</b></span><span>Generated <b>${escapeHtml(d.generated)}</b></span></div>
</header>
<main>
<div class="kpis">${kpi('Tests', String(t.tests))}${kpi('Pass rate', t.passRate === null ? '—' : `${t.passRate}%`, 'pass')}${kpi('Passed', String(t.passed), 'pass')}${kpi('Failed', String(t.failed), 'fail')}${kpi('Flaky', String(t.flaky), 'flaky')}${kpi('Skipped', String(t.skipped), 'skip')}${kpi('Duration', secs(t.durationMs))}${kpi('AC coverage', `${d.acs.filter((a) => a.status === 'covered-passing').length}/${d.acs.length}`)}</div>
<div class="card bigbar">${bar({ total: t.tests, passed: t.passed, failed: t.failed, flaky: t.flaky, skipped: t.skipped })}<p class="muted" style="margin:8px 0 0">Full Playwright report with traces: <a href="playwright-report/index.html">playwright-report/index.html</a>${Object.keys(triageCounts).length ? ` · Failure triage: ${Object.entries(triageCounts).map(([k, v]) => `${chip(k)} ${v}`).join(' ')}` : ''}</p></div>
${narrativeBlock('executive-summary', 'Executive summary')}
<div class="grid2">${breakdownTable('By feature area', d.breakdown.byArea)}${breakdownTable('By priority', d.breakdown.byPriority)}${breakdownTable('UI vs API', d.breakdown.byType)}${breakdownTable('By browser / project', d.breakdown.byProject)}</div>
<section class="card"><h2>Traceability: requirement → test case → test → result</h2><table><thead><tr><th>AC</th><th>Requirement</th><th>Case</th><th>Title</th><th>Pri</th><th>Test</th><th>Result</th></tr></thead><tbody>${d.acs
    .map((ac) => {
      const cs = d.cases.filter((c) => c.acs.includes(ac.id));
      if (!cs.length) return `<tr><td><b>${escapeHtml(ac.id)}</b></td><td>${escapeHtml(ac.text)}</td><td colspan="5">${chip('no-cases')}</td></tr>`;
      return cs
        .map((c, i) => {
          const rs = resultByCase.get(c.id) ?? [];
          const tests = rs.length ? rs.map((r) => `<a href="${escapeHtml(r.testUrl)}">${escapeHtml(r.project)}</a> ${chip(r.outcome)}`).join('<br>') : chip('not-run');
          return `<tr>${i === 0 ? `<td rowspan="${cs.length}"><b>${escapeHtml(ac.id)}</b><br>${chip(ac.status)}</td><td rowspan="${cs.length}">${escapeHtml(ac.text)}</td>` : ''}<td>${escapeHtml(c.id)}</td><td>${escapeHtml(c.title)}</td><td>${escapeHtml(c.priority)}</td><td>${escapeHtml(rs[0] ? `${rs[0].file}:${rs[0].line}` : '—')}</td><td>${tests}</td></tr>`;
        })
        .join('');
    })
    .join('')}</tbody></table></section>
<section class="card"><h2>Failures (${failures.length})</h2>${
    failures.length
      ? failures
          .map(
            (r) => `<div class="fail-item"><div><div><b>${escapeHtml(r.tcIds.join(', '))}</b> · ${escapeHtml(r.title)} · ${escapeHtml(r.project)} ${chip(r.triage?.category || 'untriaged')}</div>
<pre>${escapeHtml(r.error || '(no error message)')}</pre>
<div class="muted">${escapeHtml(r.errorLocation || `${r.file}:${r.line}`)}</div>
${r.triage ? `<p><b>Evidence:</b> ${escapeHtml(r.triage.evidence)}</p><p><b>Suspected root cause:</b> ${escapeHtml(r.triage.reasoning || '—')}</p>` : '<p class="muted">Not triaged.</p>'}
<p><a href="${escapeHtml(r.testUrl)}">Open in Playwright report (trace, steps)</a>${r.attachments.filter((a) => a.name === 'trace').map((a) => ` · <a href="${escapeHtml(a.path ?? '')}">trace.zip</a>`).join('')}</p></div>
<div>${r.screenshot ? `<a href="${escapeHtml(r.testUrl)}"><img alt="Screenshot of the failure" src="${r.screenshot}"></a>` : '<span class="muted">No screenshot</span>'}</div></div>`,
          )
          .join('')
      : '<p class="muted">No failures.</p>'
  }</section>
${flaky.length ? `<section class="card"><h2>Flaky tests (${flaky.length})</h2><table><thead><tr><th>Case</th><th>Test</th><th>Project</th><th>Retries</th><th>Triage</th></tr></thead><tbody>${flaky.map((r) => `<tr><td>${escapeHtml(r.tcIds.join(', '))}</td><td><a href="${escapeHtml(r.testUrl)}">${escapeHtml(r.title)}</a></td><td>${escapeHtml(r.project)}</td><td>${r.retries}</td><td>${chip(r.triage?.category || 'untriaged')} ${escapeHtml(r.triage?.reasoning || '')}</td></tr>`).join('')}</tbody></table></section>` : ''}
<section class="card"><h2>Coverage gaps</h2>${gaps.length ? `<table><thead><tr><th>AC</th><th>Requirement</th><th>Status</th><th>Cases</th></tr></thead><tbody>${gaps.map((a) => `<tr><td>${escapeHtml(a.id)}</td><td>${escapeHtml(a.text)}</td><td>${chip(a.status)}</td><td>${escapeHtml(a.cases.join(', ') || '—')}</td></tr>`).join('')}</tbody></table>` : '<p class="muted">Every acceptance criterion has passing tests.</p>'}</section>
${assumptionsSection(d)}
${narrativeBlock('risk-assessment', 'Risk assessment')}
<section class="card"><h2>Slowest tests</h2><table><thead><tr><th>Test</th><th>Project</th><th>Case</th><th>Duration</th></tr></thead><tbody>${d.slowest.map((s) => `<tr><td>${escapeHtml(s.title)}</td><td>${escapeHtml(s.project)}</td><td>${escapeHtml(s.tcIds.join(', '))}</td><td>${secs(s.durationMs)}</td></tr>`).join('')}</tbody></table></section>
${narrativeBlock('next-steps', 'Recommended next steps')}
</main>
<footer>Numbers on this page come from Playwright's JSON results via <code>qa report</code>; only the three narrative sections are written by agents.</footer>
</body>
</html>
`;
}

function assumptionsSection(d: ReportData): string {
  const rows = d.results.filter((r) => r.assumptions?.length);
  if (!rows.length) return '';
  return `<section class="card"><h2>Assumptions made while writing tests (${rows.length})</h2><p class="muted">The approved case did not say these details, so the test writer read them from the real page. A failure on one of these tests may mean the assumption was wrong.</p><table><thead><tr><th>Case</th><th>Project</th><th>Assumption</th><th>Result</th></tr></thead><tbody>${rows.map((r) => `<tr><td>${escapeHtml(r.tcIds.join(', '))}</td><td>${escapeHtml(r.project)}</td><td>${escapeHtml((r.assumptions ?? []).join('; '))}</td><td>${chip(r.outcome)}</td></tr>`).join('')}</tbody></table></section>`;
}

export function readNarrative(runDir: string): Record<string, string> {
  const out: Record<string, string> = {};
  for (const k of NARRATIVE_BLOCKS) {
    const text = parseFrontMatter(readText(join(runDir, '04-report', 'narrative', `${k}.md`))).body.replace(/^#\s.*\n/, '').trim();
    if (text) out[k] = text;
  }
  return out;
}

/** Build the Playwright HTML report and the custom summary page from the merged results. */
export function buildReport(runDir: string, opts: { skipHtml?: boolean } = {}, root = ROOT): { data: ReportData; problems: string[] } {
  const mergedPath = join(runDir, '03-execute', 'merged', 'results.json');
  if (!existsSync(mergedPath)) throw new QaError('No merged results. Run `npm run qa -- merge` first.');
  const state = readState(runDir);
  const merged = flattenResults(readJson<PwReport>(mergedPath), root);
  const chunks = loadChunks(runDir);
  const perChunk = chunks.flatMap((c) => {
    const p = join(runDir, '03-execute', 'raw', c.id, 'results.json');
    return existsSync(p) ? flattenResults(readJson<PwReport>(p), root) : [];
  });
  const triage = new Map<string, TriageEntry>();
  for (const c of chunks) for (const t of parseTriage(parseFrontMatter(readText(chunkFilePath(runDir, c.id))).body)) triage.set(t.key, t);
  const data = buildReportData(runDir, merged, perChunk, loadPlanCases(runDir), triage, state);
  const reportDir = join(runDir, '04-report');
  writeJson(join(reportDir, 'report-data.json'), { ...data, results: data.results.map(({ screenshot, ...r }) => ({ ...r, hasScreenshot: !!screenshot })) });
  if (!opts.skipHtml) {
    const html = join(reportDir, 'playwright-report');
    if (existsSync(html)) rmSync(html, { recursive: true, force: true });
    const res = runPlaywright(['merge-reports', '--reporter=html', relative(root, join(runDir, '03-execute', 'raw', 'blobs'))], { PLAYWRIGHT_HTML_OUTPUT_DIR: html, PLAYWRIGHT_HTML_REPORT: html, PLAYWRIGHT_HTML_OPEN: 'never' }, root);
    if (!existsSync(join(html, 'index.html'))) throw new QaError(`Could not build the Playwright HTML report (exit ${res.status}): ${(res.stderr || res.stdout).slice(-1000)}`);
  }
  writeText(join(reportDir, 'summary.html'), renderHtml(data, readNarrative(runDir)));
  appendLog(runDir, 'qa report', `summary.html and playwright-report built (${data.totals.tests} tests)`);
  return { data, problems: checkReport(runDir, data) };
}

/** Reporter review gate: narrative present, numbers in it match the data, failures categorized, links resolve. */
export function checkReport(runDir: string, data: ReportData): string[] {
  const problems: string[] = [];
  const narrative = readNarrative(runDir);
  for (const k of NARRATIVE_BLOCKS) if (!narrative[k]) problems.push(`Narrative block missing: 04-report/narrative/${k}.md`);
  const t = data.totals;
  const facts: Record<string, number> = { passed: t.passed, failed: t.failed, flaky: t.flaky, skipped: t.skipped, tests: t.tests, failures: t.failed };
  for (const [k, text] of Object.entries(narrative)) {
    for (const m of text.matchAll(/(?<![\w.-])(\d+)\s+(?:of\s+\d+\s+)?(?:tests?\s+)?(passed|failed|flaky|skipped|tests|failures)\b/gi)) {
      const word = m[2].toLowerCase();
      const n = Number(m[1]);
      if (word in facts && facts[word] !== n && !/of\s+\d+/.test(m[0])) problems.push(`${k}.md says "${m[0]}" but the data says ${facts[word]} ${word}`);
    }
    for (const m of text.matchAll(/(\d+(?:\.\d+)?)\s*%\s*pass/gi)) if (t.passRate !== null && Math.abs(Number(m[1]) - t.passRate) > 0.5) problems.push(`${k}.md says ${m[0]} but the pass rate is ${t.passRate}%`);
  }
  for (const r of data.results.filter((x) => x.outcome === 'failed' || x.outcome === 'flaky')) if (!r.triage?.category) problems.push(`${r.tcIds.join(', ')} (${r.project}) has no triage category`);
  if (!existsSync(join(runDir, '04-report', 'playwright-report', 'index.html'))) problems.push('playwright-report/index.html is missing');
  return problems;
}
