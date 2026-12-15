import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildAdapterFiles, syncAdapters } from '../lib/sync.ts';
import { parseFrontMatter } from '../lib/frontmatter.ts';
import { REPO } from './helpers.ts';

test('every agent is generated for all three tools with the right model tier', () => {
  const files = buildAdapterFiles(REPO);
  for (const name of ['qa-coordinator', 'qa-planner', 'qa-worker-test-writer']) {
    assert.ok(files.has(`.claude/agents/${name}.md`));
    assert.ok(files.has(`.cursor/agents/${name}.md`));
    assert.ok(files.has(`.github/agents/${name}.agent.md`));
  }
  const worker = parseFrontMatter(files.get('.claude/agents/qa-worker-chunk-runner.md')!).data;
  assert.equal(worker.model, 'haiku');
  assert.doesNotMatch(String(worker.tools), /Agent/, 'workers cannot spawn');
  const planner = parseFrontMatter(files.get('.claude/agents/qa-planner.md')!).data;
  assert.equal(planner.model, 'sonnet');
  assert.match(String(planner.tools), /Agent/, 'phase agents can spawn workers');
  const copilotWorker = parseFrontMatter(files.get('.github/agents/qa-worker-chunk-runner.agent.md')!).data;
  assert.equal(copilotWorker['user-invocable'], false);
  const copilotCoord = parseFrontMatter(files.get('.github/agents/qa-coordinator.agent.md')!).data;
  assert.equal(copilotCoord['user-invocable'], true);
});

test('skills are generated for Claude Code/Cursor and Copilot, plus instruction files', () => {
  const files = buildAdapterFiles(REPO);
  for (const s of ['qa-setup', 'qa-start', 'qa-status', 'qa-resume', 'qa-plan', 'qa-generate', 'qa-execute', 'qa-report']) {
    assert.ok(files.has(`.claude/skills/${s}/SKILL.md`), s);
    assert.ok(files.has(`.github/skills/${s}/SKILL.md`), s);
  }
  assert.ok(files.has('.claude/skills/qa-plan/templates/cases.md'));
  assert.match(files.get('AGENTS.md')!, /\/qa-start/);
  assert.match(files.get('CLAUDE.md')!, /@AGENTS\.md/);
  assert.match(files.get('.cursor/rules/qa.mdc')!, /alwaysApply: true/);
});

test('committed adapters are in sync with framework/', () => {
  assert.deepEqual(syncAdapters({ check: true, root: REPO }).stale, []);
});
