import { join } from 'node:path';
import { existsSync, readFileSync } from 'node:fs';
import { ROOT, readJson } from './util.ts';

export type Tool = 'claude-code' | 'cursor' | 'copilot';
export type Mode = 'nested' | 'flat';

export interface FrameworkConfig {
  runsDir: string;
  testsDir: string;
  /** Where app profiles live (one md file per app under test). They outlive runs, so they are committed. */
  appsDir: string;
  orchestration: { mode: 'auto' | Mode; perTool: Partial<Record<Tool, 'auto' | Mode>> };
  generate: { batchSize: number };
  execute: { maxTestsPerChunk: number; parallelChunks: number };
  review: { maxReworkRounds: number };
  healing: { enabled: boolean; maxAttemptsPerTest: number };
  /** Headless runners for `qa eval run`, per tool. */
  evals?: { runners: Record<string, { cmd: string[]; delegate?: boolean; tool?: Tool }>; timeoutMinutes?: number };
}

const DEFAULTS: FrameworkConfig = {
  runsDir: 'qa-runs',
  testsDir: 'tests',
  appsDir: 'apps',
  orchestration: { mode: 'auto', perTool: { 'claude-code': 'auto', cursor: 'nested', copilot: 'auto' } },
  generate: { batchSize: 5 },
  execute: { maxTestsPerChunk: 10, parallelChunks: 3 },
  review: { maxReworkRounds: 2 },
  healing: { enabled: false, maxAttemptsPerTest: 1 },
};

export function loadConfig(root = ROOT): FrameworkConfig {
  const path = join(root, 'framework.config.json');
  if (!existsSync(path)) return DEFAULTS;
  const user = readJson<Partial<FrameworkConfig>>(path);
  return {
    ...DEFAULTS,
    ...user,
    orchestration: { ...DEFAULTS.orchestration, ...user.orchestration, perTool: { ...DEFAULTS.orchestration.perTool, ...user.orchestration?.perTool } },
    generate: { ...DEFAULTS.generate, ...user.generate },
    execute: { ...DEFAULTS.execute, ...user.execute },
    review: { ...DEFAULTS.review, ...user.review },
    healing: { ...DEFAULTS.healing, ...user.healing },
  };
}

export const TOOLS: Tool[] = ['claude-code', 'cursor', 'copilot'];

export function isTool(v: unknown): v is Tool {
  return typeof v === 'string' && (TOOLS as string[]).includes(v);
}

/**
 * Decide nested vs flat orchestration for a tool.
 * Claude Code: nesting needs a subagent spawn depth of at least 2 (M0 found cloud sessions set 1).
 * Cursor: main + direct subagents can spawn, so nested works.
 * Copilot: nesting under the Copilot harness is undocumented, so flat until proven.
 */
export function resolveMode(tool: Tool, config: FrameworkConfig, env: NodeJS.ProcessEnv = process.env, root = ROOT): { mode: Mode; reason: string } {
  // QA_ORCHESTRATION=flat|nested overrides everything (e.g. a headless CLI run that cannot nest).
  if (env.QA_ORCHESTRATION === 'flat' || env.QA_ORCHESTRATION === 'nested') return { mode: env.QA_ORCHESTRATION, reason: `QA_ORCHESTRATION=${env.QA_ORCHESTRATION}` };
  const setting = config.orchestration.perTool[tool] ?? config.orchestration.mode;
  if (setting === 'nested' || setting === 'flat') return { mode: setting, reason: `framework.config.json sets ${tool} to ${setting}` };
  if (tool === 'claude-code') {
    const depth = env.CLAUDE_CODE_MAX_SUBAGENT_SPAWN_DEPTH;
    if (depth !== undefined && Number(depth) < 2) return { mode: 'flat', reason: `CLAUDE_CODE_MAX_SUBAGENT_SPAWN_DEPTH=${depth} (< 2)` };
    return { mode: 'nested', reason: 'Claude Code allows 3 levels of subagents by default' };
  }
  if (tool === 'cursor') return { mode: 'nested', reason: 'Cursor lets a subagent start one more level of subagents' };
  // VS Code (Copilot local harness) nests up to 5 levels when this setting is on; the repo ships it in .vscode/settings.json.
  const settings = join(root, '.vscode', 'settings.json');
  if (existsSync(settings)) {
    try {
      const v = JSON.parse(readFileSync(settings, 'utf8').replace(/^\s*\/\/.*$/gm, '')) as Record<string, unknown>;
      if (v['chat.subagents.allowInvocationsFromSubagents'] === true) return { mode: 'nested', reason: 'VS Code setting chat.subagents.allowInvocationsFromSubagents is on (.vscode/settings.json)' };
    } catch {
      /* unreadable settings: fall through to flat */
    }
  }
  return { mode: 'flat', reason: 'chat.subagents.allowInvocationsFromSubagents is off, so Copilot runs flat' };
}
