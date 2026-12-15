import { existsSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join } from 'node:path';
import { loadConfig, resolveMode, type Tool } from './config.ts';
import { runsDir } from './state.ts';
import { syncAdapters } from './sync.ts';
import { ROOT, mdTable, nowIso, readJson, readText, writeJson, writeText } from './util.ts';

export type CheckStatus = 'pass' | 'fail' | 'warn' | 'skip';
export interface Check { name: string; status: CheckStatus; blocking: boolean; detail: string; fix?: string; by: 'qa doctor' | 'agent' }
export interface DoctorOptions { tool: Tool; scope: 'web' | 'api' | 'both'; jira: boolean; explore: boolean; offline: boolean }

export const MCP_CONFIG: Record<Tool, { file: string; key: 'mcpServers' | 'servers' }> = {
  'claude-code': { file: '.mcp.json', key: 'mcpServers' },
  cursor: { file: '.cursor/mcp.json', key: 'mcpServers' },
  copilot: { file: '.vscode/mcp.json', key: 'servers' },
};

function envFile(root: string): Record<string, string> {
  const out: Record<string, string> = {};
  for (const line of readText(join(root, '.env')).split('\n')) {
    const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/);
    if (m) out[m[1]] = m[2].replace(/^['"]|['"]$/g, '');
  }
  return out;
}

async function reachable(url: string): Promise<{ ok: boolean; detail: string }> {
  // Behind a proxy (HTTPS_PROXY), Node's fetch does not use it, so go through Playwright, which does
  // when we pass it, exactly as the tests will.
  if (process.env.HTTPS_PROXY || process.env.https_proxy) {
    try {
      const { request } = await import('@playwright/test');
      const { proxyFromEnv } = await import('../../tests/support/proxy.ts');
      const ctx = await request.newContext({ proxy: proxyFromEnv(), timeout: 10_000 });
      try {
        const res = await ctx.get(url, { maxRedirects: 5 });
        return { ok: res.status() < 500, detail: `HTTP ${res.status()} (via proxy)` };
      } finally {
        await ctx.dispose();
      }
    } catch (e) {
      return { ok: false, detail: `${(e as Error).message.split('\n')[0].slice(0, 120)} (via proxy)` };
    }
  }
  try {
    const res = await fetch(url, { method: 'GET', redirect: 'follow', signal: AbortSignal.timeout(10_000) });
    return { ok: res.status < 500, detail: `HTTP ${res.status}` };
  } catch (e) {
    const err = e as Error & { cause?: { code?: string } };
    return { ok: false, detail: err.cause?.code || err.name || 'network error' };
  }
}

export async function runDoctor(opts: DoctorOptions, root = ROOT): Promise<Check[]> {
  const checks: Check[] = [];
  const add = (c: Omit<Check, 'by'>) => checks.push({ ...c, by: 'qa doctor' });

  // Node
  const [maj, min] = process.versions.node.split('.').map(Number);
  add({ name: 'Node.js version', status: maj > 22 || (maj === 22 && min >= 18) ? 'pass' : 'fail', blocking: true, detail: `v${process.versions.node} (need 22.18+)`, fix: 'Install Node.js 22.18 or newer (LTS).' });

  // Dependencies
  const req = createRequire(join(root, 'package.json'));
  let pwVersion = '';
  try {
    pwVersion = (req('@playwright/test/package.json') as { version: string }).version;
    add({ name: 'Project dependencies', status: 'pass', blocking: true, detail: `@playwright/test ${pwVersion}` });
  } catch {
    add({ name: 'Project dependencies', status: 'fail', blocking: true, detail: '@playwright/test not installed', fix: 'Run `npm install`.' });
  }

  // Browsers
  const env = { ...envFile(root), ...process.env };
  const browsers = (env.BROWSERS || 'chromium').split(',').map((b) => b.trim()).filter(Boolean);
  if (opts.scope === 'api') add({ name: 'Playwright browsers', status: 'skip', blocking: false, detail: 'API-only scope' });
  else if (pwVersion) {
    const pw = req('@playwright/test') as Record<string, { executablePath(): string }>;
    for (const b of browsers) {
      let path = '';
      try {
        path = pw[b]?.executablePath() ?? '';
      } catch {
        path = '';
      }
      add({ name: `Browser: ${b}`, status: path && existsSync(path) ? 'pass' : 'fail', blocking: true, detail: path && existsSync(path) ? 'installed' : 'not installed', fix: `Run \`npx playwright install ${b}\`.` });
    }
  }

  // MCP config
  const mcp = MCP_CONFIG[opts.tool];
  let servers: Record<string, unknown> = {};
  try {
    servers = (readJson<Record<string, Record<string, unknown>>>(join(root, mcp.file))[mcp.key] ?? {}) as Record<string, unknown>;
  } catch {
    servers = {};
  }
  const hasServer = (name: string) => Object.keys(servers).some((k) => k.toLowerCase().includes(name));
  add({ name: 'Atlassian MCP configured', status: hasServer('atlassian') ? 'pass' : opts.jira ? 'fail' : 'warn', blocking: opts.jira, detail: `${mcp.file} ${hasServer('atlassian') ? 'has' : 'has no'} an atlassian server`, fix: `Add the atlassian server to ${mcp.file} (template in docs/USAGE.md).` });
  add({ name: 'Playwright MCP configured', status: hasServer('playwright') ? 'pass' : opts.explore ? 'fail' : 'warn', blocking: opts.explore, detail: `${mcp.file} ${hasServer('playwright') ? 'has' : 'has no'} a playwright server`, fix: `Add the playwright server to ${mcp.file}.` });

  // .env
  const need = [...(opts.scope !== 'api' ? ['BASE_URL'] : []), ...(opts.scope !== 'web' ? ['API_URL'] : [])];
  const missing = need.filter((k) => !env[k]);
  add({ name: '.env variables', status: missing.length ? 'fail' : 'pass', blocking: true, detail: missing.length ? `missing: ${missing.join(', ')}` : `set: ${need.join(', ')} (values not shown)`, fix: 'Copy .env.example to .env and fill it in.' });
  const optional = ['TEST_USER_EMAIL', 'TEST_USER_PASSWORD'].filter((k) => !env[k]);
  if (optional.length) add({ name: 'Test account variables', status: 'warn', blocking: false, detail: `not set: ${optional.join(', ')}`, fix: 'Needed only for tests that log in.' });

  // Reachability
  for (const [k, label] of [['BASE_URL', 'App reachable'], ['API_URL', 'API reachable']] as const) {
    if (!need.includes(k) || !env[k]) continue;
    if (opts.offline) {
      add({ name: label, status: 'skip', blocking: false, detail: '--offline' });
      continue;
    }
    const r = await reachable(env[k]!);
    add({ name: label, status: r.ok ? 'pass' : 'fail', blocking: true, detail: `${k} → ${r.detail}`, fix: 'Check the URL, VPN or proxy.' });
  }

  // Adapters
  const stale = syncAdapters({ check: true, root }).stale;
  add({ name: 'Agent adapters in sync', status: stale.length ? 'warn' : 'pass', blocking: false, detail: stale.length ? `${stale.length} stale files` : 'up to date', fix: 'Run `npm run sync`.' });

  // Orchestration
  const mode = resolveMode(opts.tool, loadConfig(root), process.env, root);
  add({ name: 'Orchestration mode', status: 'pass', blocking: false, detail: `${mode.mode}: ${mode.reason}` });
  return checks;
}

export function setupCheckPath(root = ROOT): string {
  return join(runsDir(root), 'setup-check.json');
}

export interface SetupCheck { updated: string; tool: Tool; scope: string; checks: Check[] }

export function saveSetupCheck(sc: SetupCheck, root = ROOT): string {
  writeJson(setupCheckPath(root), sc);
  const blocking = sc.checks.filter((c) => c.blocking && c.status === 'fail');
  const md = `# Setup check

- **Updated:** ${sc.updated}
- **Tool:** ${sc.tool} · **Scope:** ${sc.scope}
- **Result:** ${blocking.length ? `BLOCKED (${blocking.length} blocking failure${blocking.length > 1 ? 's' : ''})` : 'READY'}

${mdTable(['Check', 'Status', 'Blocking', 'Detail', 'Fix', 'By'], sc.checks.map((c) => [c.name, c.status.toUpperCase(), c.blocking ? 'yes' : 'no', c.detail, c.status === 'fail' || c.status === 'warn' ? (c.fix ?? '') : '', c.by]))}
`;
  writeText(join(runsDir(root), 'setup-check.md'), md);
  return md;
}

export function loadSetupCheck(root = ROOT): SetupCheck | null {
  return existsSync(setupCheckPath(root)) ? readJson<SetupCheck>(setupCheckPath(root)) : null;
}

/** Record a check the agent did through its own MCP client (e.g. Atlassian token). */
export function recordAgentCheck(name: string, status: CheckStatus, detail: string, blocking: boolean, root = ROOT): SetupCheck {
  const sc = loadSetupCheck(root);
  if (!sc) throw new Error('Run `npm run qa -- doctor` first.');
  sc.checks = sc.checks.filter((c) => c.name !== name);
  sc.checks.push({ name, status, blocking, detail, by: 'agent' });
  sc.updated = nowIso();
  saveSetupCheck(sc, root);
  return sc;
}

export function isBlocked(sc: SetupCheck): boolean {
  return sc.checks.some((c) => c.blocking && c.status === 'fail');
}
