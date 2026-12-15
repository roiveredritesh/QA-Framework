import { agentTiers } from './sync.ts';
import { ROOT } from './util.ts';

export type ModelCheck = 'ok' | 'mismatch' | 'unverified';

/**
 * Compare the model a worker says it ran on with the tier its agent asks for.
 * Tools can silently swap models (Cursor falls back when a plan or admin blocks one), so the
 * self-report is the only signal inside a run. "unknown" or an empty report is "unverified".
 */
export function checkModel(reported: string, agent: string | undefined, root = ROOT): { check: ModelCheck; expected: string } {
  const tiers = agentTiers(root);
  const info = agent ? tiers.get(agent) : undefined;
  if (agent && !info) throw new Error(`Unknown agent "${agent}". Known: ${[...tiers.keys()].join(', ')}`);
  const tier = info ?? { tier: 'haiku', match: [...tiers.values()].find((t) => t.tier === 'haiku')?.match ?? 'haiku' };
  const r = reported.trim().toLowerCase();
  if (!r || r === 'unknown' || r === 'n/a') return { check: 'unverified', expected: tier.tier };
  return { check: r.includes(tier.match.toLowerCase()) ? 'ok' : 'mismatch', expected: tier.tier };
}
