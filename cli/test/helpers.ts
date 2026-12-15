import { mkdtempSync, mkdirSync, symlinkSync, writeFileSync, cpSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';

export const REPO = resolve(import.meta.dirname, '..', '..');

/** A throwaway project root with the repo's node_modules and config. */
export function tempProject(withPlaywright = false): string {
  const dir = mkdtempSync(join(tmpdir(), 'qa-test-'));
  writeFileSync(join(dir, 'framework.config.json'), JSON.stringify({ runsDir: 'qa-runs' }));
  writeFileSync(join(dir, 'package.json'), JSON.stringify({ name: 'tmp', type: 'module', private: true }));
  if (withPlaywright) {
    symlinkSync(join(REPO, 'node_modules'), join(dir, 'node_modules'), 'junction');
    mkdirSync(join(dir, 'tests', 'specs', 'api'), { recursive: true });
    writeFileSync(
      join(dir, 'playwright.config.ts'),
      `import { defineConfig } from '@playwright/test';
export default defineConfig({ testDir: './tests/specs', retries: 0, reporter: 'list', projects: [{ name: 'api', testDir: './tests/specs/api' }] });
`,
    );
  }
  return dir;
}

export function copyInto(dir: string, rel: string, from: string): void {
  cpSync(join(REPO, from), join(dir, rel), { recursive: true });
}

export const INTAKE = `# Intake

## Acceptance criteria

- **AC1:** Search shows matching products.
- **AC2:** Product detail returns 404 for unknown ids.

## Environment
`;

export const PLAN = `# Test plan

## Search

| ID | Title | Type | Priority | AC | Preconditions | Steps | Expected | Test data |
|---|---|---|---|---|---|---|---|---|
| TC-001 | Search pliers | API | P1 | AC1 | none | 1. GET /products/search?q=pliers | 200, all names contain pliers | none |
| TC-002 | Search nothing | API | P2 | AC1 | none | 1. GET /products/search?q=zzz | 200, empty list | none |

## Detail

| ID | Title | Type | Priority | AC | Preconditions | Steps | Expected | Test data |
|---|---|---|---|---|---|---|---|---|
| TC-003 | Unknown id | API | P1 | AC2 | none | 1. GET /products/nope | 404 | none |
| TC-004 | Known id | API | P2 | AC2 | none | 1. GET /products/{id} | 200 | none |
`;
