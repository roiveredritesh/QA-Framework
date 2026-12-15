// Headless page snapshots for exploration when no Playwright MCP is available (e.g. in CI).
// Records, per step: URL, title, headings, every element with a test id, and the ARIA snapshot.
import { createRequire } from 'node:module';
import { join } from 'node:path';
import { QaError, ROOT, mdTable, nowIso, writeText } from './util.ts';

export interface SnapshotStep { kind: 'goto' | 'click' | 'fill' | 'press' | 'snap'; target?: string; value?: string }

/**
 * Steps: `goto:/path`, `click:<test-id>`, `fill:<test-id>=<text>`, `press:<test-id>=<key>`, `snap:<label>`.
 * Every goto is also snapped. Read-only use only: never submit payments or delete anything.
 */
export function parseSteps(specs: string[]): SnapshotStep[] {
  return specs.map((s) => {
    const m = s.match(/^(goto|click|fill|press|snap):(.*)$/);
    if (!m) throw new QaError(`Bad step "${s}". Use goto:/path, click:<test-id>, fill:<test-id>=text, press:<test-id>=Key, snap:<label>`);
    const [target, ...rest] = m[2].split('=');
    return { kind: m[1] as SnapshotStep['kind'], target, value: rest.join('=') || undefined };
  });
}

interface Page {
  goto(url: string, o?: object): Promise<unknown>;
  waitForLoadState(s: string, o?: object): Promise<void>;
  waitForTimeout(ms: number): Promise<void>;
  title(): Promise<string>;
  url(): string;
  getByTestId(id: string): { first(): { click(o?: object): Promise<void>; fill(v: string, o?: object): Promise<void>; press(k: string, o?: object): Promise<void> } };
  locator(sel: string): { ariaSnapshot(): Promise<string> };
  evaluate<T>(fn: (attr: string) => T, arg: string): Promise<T>;
}

export async function snapshot(runDir: string, name: string, baseUrl: string, steps: SnapshotStep[], root = ROOT): Promise<string> {
  const req = createRequire(join(root, 'package.json'));
  const { chromium, selectors } = req('@playwright/test') as { chromium: { launch(): Promise<{ newPage(o: object): Promise<Page>; close(): Promise<void> }> }; selectors: { setTestIdAttribute(a: string): void } };
  const testIdAttr = process.env.TEST_ID_ATTRIBUTE || 'data-test';
  selectors.setTestIdAttribute(testIdAttr);
  const browser = await chromium.launch();
  const sections: string[] = [];
  try {
    const page = await browser.newPage({ baseURL: baseUrl });
    const snap = async (label: string) => {
      await page.waitForLoadState('networkidle', { timeout: 15_000 }).catch(() => undefined);
      const els = await page.evaluate((attr: string) => {
        return Array.from(document.querySelectorAll(`[${attr}]`)).slice(0, 300).map((el) => {
          const h = el as HTMLElement;
          const r = h.getBoundingClientRect();
          return {
            id: h.getAttribute(attr) ?? '',
            tag: h.tagName.toLowerCase(),
            type: h.getAttribute('type') ?? '',
            role: h.getAttribute('role') ?? '',
            text: (h.innerText || h.getAttribute('value') || h.getAttribute('placeholder') || h.getAttribute('aria-label') || '').trim().replace(/\s+/g, ' ').slice(0, 60),
            visible: r.width > 0 && r.height > 0,
          };
        });
      }, testIdAttr);
      const headings = await page.evaluate(() => Array.from(document.querySelectorAll('h1,h2,h3')).map((h) => `${h.tagName}: ${(h as HTMLElement).innerText.trim()}`).slice(0, 20), '');
      let aria = '';
      try {
        aria = (await page.locator('body').ariaSnapshot()).split('\n').slice(0, 120).join('\n');
      } catch {
        aria = '(unavailable)';
      }
      const counts = new Map<string, number>();
      for (const e of els) counts.set(e.id, (counts.get(e.id) ?? 0) + 1);
      const seen = new Set<string>();
      const rows = els.filter((e) => (seen.has(e.id) ? false : (seen.add(e.id), true))).map((e) => [`\`getByTestId('${e.id}')\``, counts.get(e.id), e.tag + (e.type ? `[${e.type}]` : ''), e.text, e.visible ? 'yes' : 'no']);
      sections.push(`## ${label}\n\n- **URL:** ${page.url()}\n- **Title:** ${await page.title()}\n- **Headings:** ${headings.join(' · ') || '(none)'}\n\n### Elements with \`${testIdAttr}\`\n\n${mdTable(['Locator', 'Count', 'Tag', 'Text (first)', 'Visible'], rows)}\n\n<details><summary>ARIA snapshot (first 120 lines)</summary>\n\n\`\`\`yaml\n${aria}\n\`\`\`\n\n</details>\n`);
    };
    for (const s of steps) {
      if (s.kind === 'goto') {
        await page.goto(s.target!, { waitUntil: 'domcontentloaded', timeout: 30_000 });
        await snap(`goto ${s.target}`);
      } else if (s.kind === 'snap') await snap(s.target || 'snapshot');
      else {
        // A missing element is a finding, not a crash: note it and keep exploring.
        try {
          const el = page.getByTestId(s.target!).first();
          if (s.kind === 'click') await el.click({ timeout: 8_000 });
          else if (s.kind === 'fill') await el.fill(s.value ?? '', { timeout: 8_000 });
          else await el.press(s.value ?? 'Enter', { timeout: 8_000 });
        } catch (e) {
          sections.push(`> Step \`${s.kind}:${s.target}\` failed: ${String((e as Error).message).split('\n')[0]}\n`);
        }
      }
    }
  } finally {
    await browser.close();
  }
  const file = join(runDir, '01-plan', 'exploration', `${name}.snapshot.md`);
  writeText(file, `---\nflow: ${name}\nbase_url: ${baseUrl}\nwritten_by: qa snapshot\ntaken: ${nowIso()}\n---\n# Snapshot: ${name}\n\nWritten by \`qa snapshot\` (headless, read-only). Use the locators below in page objects.\n\n${sections.join('\n')}`);
  return file;
}
