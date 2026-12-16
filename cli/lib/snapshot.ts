// Headless page snapshots for exploration when no Playwright MCP is available (e.g. in CI), and for test
// writers who must see the real page before writing a step the case does not spell out.
// Records, per step: URL, title, frames, headings, form controls with a suggested locator, every element
// with a test id, and the ARIA snapshot. Works on legacy pages: framesets, iframes, table-layout forms
// without labels, generated ids.
import { createRequire } from 'node:module';
import { join } from 'node:path';
import type { Browser, Frame, Locator, Page } from '@playwright/test';
import { QaError, ROOT, mdTable, nowIso, writeText } from './util.ts';

export interface SnapshotStep { kind: 'goto' | 'click' | 'fill' | 'press' | 'snap'; target?: string; value?: string }

const STEP_HELP = 'Use goto:/path, click:<target>, fill:<target>=text, press:<target>=Key, snap:<label>. A target is a test id, or label:<text>, role:<role>:<name>, text:<text>, css:<selector>; prefix in:<frame css>| to act inside a frame.';

/**
 * Steps: `goto:/path`, `click:<target>`, `fill:<target>=<text>`, `press:<target>=<key>`, `snap:<label>`.
 * Every goto is also snapped. Read-only use only: never submit payments or delete anything.
 */
export function parseSteps(specs: string[]): SnapshotStep[] {
  return specs.map((s) => {
    const m = s.match(/^(goto|click|fill|press|snap):(.*)$/);
    if (!m) throw new QaError(`Bad step "${s}". ${STEP_HELP}`);
    const kind = m[1] as SnapshotStep['kind'];
    if (kind !== 'fill' && kind !== 'press') return { kind, target: m[2] };
    // The value follows the last "=", so css targets like css:input[name=q] keep theirs.
    const eq = m[2].lastIndexOf('=');
    if (eq < 0) return { kind, target: m[2] };
    return { kind, target: m[2].slice(0, eq), value: m[2].slice(eq + 1) };
  });
}

/** Resolve a step target to a locator: test id (default), label:, role:, text:, css:, with an optional in:<frame>| prefix. */
export function resolveTarget(page: Page, target: string): Locator {
  let scope: Page | ReturnType<Page['frameLocator']> = page;
  let t = target;
  while (t.startsWith('in:')) {
    const bar = t.indexOf('|');
    if (bar < 0) throw new QaError(`Bad target "${target}": in:<frame css>|<target>`);
    scope = scope.frameLocator(t.slice(3, bar));
    t = t.slice(bar + 1);
  }
  const [kind, ...rest] = t.split(':');
  const arg = rest.join(':');
  switch (kind) {
    case 'label':
      return scope.getByLabel(arg).first();
    case 'text':
      return scope.getByText(arg).first();
    case 'css':
      return scope.locator(arg).first();
    case 'role': {
      const [role, ...name] = arg.split(':');
      return scope.getByRole(role as Parameters<Page['getByRole']>[0], name.length ? { name: name.join(':') } : undefined).first();
    }
    default:
      return scope.getByTestId(t).first();
  }
}

interface Control { tag: string; type: string; role: string; name: string; id: string; testId: string; label: string; labelKind: string; nearby: string; text: string; visible: boolean }

/** Runs in the page: describe form controls and buttons, including the text next to unlabeled inputs. */
function describeControls(attr: string): Control[] {
  const clean = (s: string | null | undefined) => (s ?? '').replace(/\s+/g, ' ').trim().slice(0, 60);
  const els = Array.from(document.querySelectorAll('input, select, textarea, button, a[href], [role=button], [role=link], [role=tab], [role=menuitem]')).slice(0, 200);
  return els
    .filter((el) => !(el instanceof HTMLInputElement && el.type === 'hidden'))
    .map((el) => {
      const h = el as HTMLElement & { labels?: NodeListOf<HTMLLabelElement>; value?: string; placeholder?: string };
      const r = h.getBoundingClientRect();
      let label = clean(h.getAttribute('aria-label'));
      let labelKind = label ? 'aria-label' : '';
      const lb = h.getAttribute('aria-labelledby');
      if (!label && lb) {
        label = clean(lb.split(/\s+/).map((id) => document.getElementById(id)?.textContent ?? '').join(' '));
        labelKind = label ? 'labelledby' : '';
      }
      if (!label && h.labels && h.labels.length) {
        label = clean(h.labels[0].innerText);
        labelKind = label ? 'label' : '';
      }
      if (!label && h.placeholder) {
        label = clean(h.placeholder);
        labelKind = 'placeholder';
      }
      // Table-layout forms: the label text sits in the previous cell, or just before the input.
      let nearby = '';
      const cell = h.closest('td, th');
      if (cell && cell.previousElementSibling) nearby = clean((cell.previousElementSibling as HTMLElement).innerText);
      if (!nearby && h.previousSibling && h.previousSibling.nodeType === 3) nearby = clean(h.previousSibling.textContent);
      const text = clean(h.innerText || (h instanceof HTMLInputElement && ['submit', 'button', 'reset'].includes(h.type) ? h.value : '') || h.getAttribute('title'));
      return {
        tag: h.tagName.toLowerCase(),
        type: h.getAttribute('type') ?? '',
        role: h.getAttribute('role') ?? '',
        name: h.getAttribute('name') ?? '',
        id: h.id,
        testId: h.getAttribute(attr) ?? '',
        label,
        labelKind,
        nearby,
        text,
        visible: r.width > 0 && r.height > 0,
      };
    });
}

const GENERATED_ID = /(^ctl\d|_ctl\d|^j_id|^ext-gen|^gwt-|^yui_|\d{4,}|[0-9a-f]{8}-[0-9a-f]{4})/i;

/** Suggest a locator for a control, best first, and say how much to trust it. */
export function suggestLocator(c: Control): { locator: string; note: string } {
  const q = (s: string) => `'${s.replace(/\\/g, '\\\\').replace(/'/g, "\\'")}'`;
  const isButton = c.tag === 'button' || c.role === 'button' || (c.tag === 'input' && ['submit', 'button', 'reset', 'image'].includes(c.type));
  const isLink = c.tag === 'a' || c.role === 'link';
  if (c.testId) return { locator: `getByTestId(${q(c.testId)})`, note: 'test id' };
  if (isButton && (c.text || c.label)) return { locator: `getByRole('button', { name: ${q(c.text || c.label)} })`, note: 'role + name' };
  if (isLink && (c.text || c.label)) return { locator: `getByRole('link', { name: ${q(c.text || c.label)} })`, note: 'role + name' };
  if (c.role && (c.text || c.label)) return { locator: `getByRole(${q(c.role)}, { name: ${q(c.text || c.label)} })`, note: 'role + name' };
  if (c.label && c.labelKind === 'placeholder') return { locator: `getByPlaceholder(${q(c.label)})`, note: 'placeholder' };
  if (c.label) return { locator: `getByLabel(${q(c.label)})`, note: c.labelKind };
  if (c.name) return { locator: `locator('${c.tag}[name="${c.name}"]')`, note: `no label${c.nearby ? `; text before it: "${c.nearby}"` : ''}. CSS fallback: say why in a comment` };
  if (c.id && !GENERATED_ID.test(c.id)) return { locator: `locator('#${c.id}')`, note: `no label or name${c.nearby ? `; text before it: "${c.nearby}"` : ''}. CSS fallback` };
  return { locator: '(none stable)', note: `no label, name or stable id${c.id ? ` (id "${c.id}" looks generated)` : ''}${c.nearby ? `; text before it: "${c.nearby}"` : ''}. Ask, or add a test id` };
}

async function framePrefix(frame: Frame): Promise<string> {
  const chain: string[] = [];
  let f: Frame | null = frame;
  while (f && f.parentFrame()) {
    const el = await f.frameElement();
    const sel = await el.evaluate((e: Element) => {
      const tag = e.tagName.toLowerCase();
      const name = e.getAttribute('name');
      const id = e.getAttribute('id');
      const title = e.getAttribute('title');
      if (name) return `${tag}[name="${name}"]`;
      if (id) return `${tag}#${id}`;
      if (title) return `${tag}[title="${title}"]`;
      const src = e.getAttribute('src') ?? '';
      return src ? `${tag}[src*="${src.split('?')[0].split('/').pop()}"]` : tag;
    });
    chain.unshift(`frameLocator('${sel}')`);
    f = f.parentFrame();
  }
  return chain.length ? `page.${chain.join('.')}.` : 'page.';
}

export async function snapshot(runDir: string, name: string, baseUrl: string, steps: SnapshotStep[], root = ROOT, outFile?: string): Promise<string> {
  const req = createRequire(join(root, 'package.json'));
  const { chromium, selectors } = req('@playwright/test') as { chromium: { launch(): Promise<Browser> }; selectors: { setTestIdAttribute(a: string): void } };
  const testIdAttr = process.env.TEST_ID_ATTRIBUTE || 'data-test';
  selectors.setTestIdAttribute(testIdAttr);
  const browser = await chromium.launch();
  const sections: string[] = [];
  const dialogs: string[] = [];
  try {
    const page = await browser.newPage({ baseURL: baseUrl });
    // Legacy apps use alert/confirm; dismiss so nothing is confirmed, and record the text.
    page.on('dialog', (d) => {
      dialogs.push(`${d.type()}: ${d.message().slice(0, 120)}`);
      void d.dismiss().catch(() => undefined);
    });
    const snap = async (label: string) => {
      await page.waitForLoadState('networkidle', { timeout: 15_000 }).catch(() => undefined);
      const frames = page.frames();
      const frameRows: unknown[][] = [];
      const controlRows: unknown[][] = [];
      const testIdRows: unknown[][] = [];
      const arias: string[] = [];
      for (const frame of frames) {
        const prefix = await framePrefix(frame).catch(() => 'page.');
        const where = frame === page.mainFrame() ? 'main' : frame.name() || frame.url().split('/').pop() || '(frame)';
        if (frame !== page.mainFrame()) frameRows.push([where, frame.url(), `\`${prefix.replace(/\.$/, '')}\``]);
        let controls: Control[] = [];
        try {
          controls = await frame.evaluate(describeControls, testIdAttr);
        } catch {
          continue; // cross-origin or detached frame
        }
        for (const c of controls) {
          const s = suggestLocator(c);
          controlRows.push([where, c.tag + (c.type ? `[${c.type}]` : ''), c.label || c.text || (c.nearby ? `(near "${c.nearby}")` : ''), s.locator === '(none stable)' ? s.locator : `\`${prefix}${s.locator}\``, s.note, c.visible ? 'yes' : 'no']);
          if (c.testId) testIdRows.push([where, `\`getByTestId('${c.testId}')\``, c.tag, c.text]);
        }
        const others = await frame
          .evaluate((attr: string) => Array.from(document.querySelectorAll(`[${attr}]`)).filter((e) => !e.matches('input, select, textarea, button, a[href]')).slice(0, 150).map((e) => [e.getAttribute(attr) ?? '', e.tagName.toLowerCase(), ((e as HTMLElement).innerText || '').trim().replace(/\s+/g, ' ').slice(0, 60)]), testIdAttr)
          .catch(() => [] as string[][]);
        const seen = new Set(testIdRows.map((r) => String(r[1])));
        for (const [id, tag, text] of others) {
          const loc = `\`getByTestId('${id}')\``;
          if (!seen.has(loc)) {
            seen.add(loc);
            testIdRows.push([where, loc, tag, text]);
          }
        }
        try {
          const aria = (await frame.locator('body').ariaSnapshot()).split('\n').slice(0, frame === page.mainFrame() ? 120 : 60).join('\n');
          arias.push(`# ${where}\n${aria}`);
        } catch {
          /* frameset documents have no body */
        }
      }
      const headings = await page.evaluate(() => Array.from(document.querySelectorAll('h1,h2,h3')).map((h) => `${h.tagName}: ${(h as HTMLElement).innerText.trim()}`).slice(0, 20));
      sections.push(
        `## ${label}\n\n- **URL:** ${page.url()}\n- **Title:** ${await page.title()}\n- **Headings (main):** ${headings.join(' · ') || '(none)'}\n- **Frames:** ${frameRows.length || 'none'}\n${dialogs.length ? `- **Dialogs (dismissed):** ${dialogs.splice(0).join(' · ')}\n` : ''}\n` +
          (frameRows.length ? `### Frames\n\n${mdTable(['Frame', 'URL', 'Reach it with'], frameRows)}\n\n` : '') +
          `### Form controls and buttons\n\n${controlRows.length ? mdTable(['Frame', 'Element', 'Label or text', 'Suggested locator', 'Why / trust', 'Visible'], controlRows) : '(none)'}\n\n` +
          `### Elements with \`${testIdAttr}\`\n\n${testIdRows.length ? mdTable(['Frame', 'Locator', 'Tag', 'Text (first)'], testIdRows) : '(none: the app has no test ids under this attribute)'}\n\n` +
          `<details><summary>ARIA snapshot</summary>\n\n\`\`\`yaml\n${arias.join('\n') || '(unavailable)'}\n\`\`\`\n\n</details>\n`,
      );
    };
    for (const s of steps) {
      if (s.kind === 'goto') {
        await page.goto(s.target!, { waitUntil: 'domcontentloaded', timeout: 30_000 });
        await snap(`goto ${s.target}`);
      } else if (s.kind === 'snap') await snap(s.target || 'snapshot');
      else {
        // A missing element is a finding, not a crash: note it and keep exploring.
        try {
          const el = resolveTarget(page, s.target!);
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
  const file = outFile ?? join(runDir, '01-plan', 'exploration', `${name}.snapshot.md`);
  writeText(
    file,
    `---\nflow: ${name}\nbase_url: ${baseUrl}\nwritten_by: qa snapshot\ntaken: ${nowIso()}\n---\n# Snapshot: ${name}\n\nWritten by \`qa snapshot\` (headless, read-only). Suggested locators are ranked: test id, role + name, label, placeholder, then CSS fallbacks that need a reason. "(none stable)" means ask or add a test id; do not guess.\n\n${sections.join('\n')}`,
  );
  return file;
}
