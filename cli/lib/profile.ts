// App profiles: one markdown file per app under test (apps/<app>.md) that records its quirks: frames,
// login flow, stable selectors, waits. Runs read it and add to it, so later runs do not rediscover them.
import { existsSync } from 'node:fs';
import { join, relative } from 'node:path';
import { loadConfig } from './config.ts';
import { parseFrontMatter, withFrontMatter } from './frontmatter.ts';
import { QaError, ROOT, listFiles, nowIso, readText, slug as slugify, writeText } from './util.ts';

export const PROFILE_SECTIONS = ['Frames and windows', 'Login flow', 'Stable selectors', 'Waits and loading', 'Known quirks', 'Not testable here', 'Change log'];
const TEMPLATE = ['framework', 'skills', 'qa-app-profile', 'templates', 'app-profile.md'];

export function appSlug(text: string): string {
  let s = text.trim();
  try {
    if (/^https?:\/\//i.test(s)) s = new URL(s).hostname.replace(/^www\./, '');
  } catch {
    /* not a URL: use as is */
  }
  return slugify(s);
}

export function profilePath(app: string, root = ROOT, rel = false): string {
  const p = join(root, loadConfig(root).appsDir, `${app}.md`);
  return rel ? relative(root, p).split('\\').join('/') : p;
}

export function listProfiles(root = ROOT): string[] {
  return listFiles(join(root, loadConfig(root).appsDir), (n) => n.endsWith('.md') && n !== 'README.md').map((f) => f.split(/[\\/]/).pop()!.replace(/\.md$/, ''));
}

/** Create apps/<app>.md from the template if it does not exist. */
export function initProfile(app: string, baseUrl = '', root = ROOT): { path: string; created: boolean } {
  if (!/^[a-z0-9][a-z0-9-]*$/.test(app)) throw new QaError(`App name "${app}" must be lower case letters, digits and dashes (e.g. ${appSlug(app) || 'my-app'})`);
  const path = profilePath(app, root);
  if (existsSync(path)) return { path, created: false };
  const template = readText(join(root, ...TEMPLATE));
  if (!template) throw new QaError(`Template missing: ${TEMPLATE.join('/')}`);
  const date = nowIso().slice(0, 10);
  writeText(path, template.replaceAll('{{APP}}', app).replaceAll('{{BASE_URL}}', baseUrl || 'unknown').replaceAll('{{DATE}}', date));
  return { path, created: true };
}

function sections(body: string): Map<string, { start: number; end: number }> {
  const lines = body.split('\n');
  const out = new Map<string, { start: number; end: number }>();
  let current = '';
  for (let i = 0; i < lines.length; i++) {
    const h = lines[i].match(/^##\s+(.*)$/);
    if (h) {
      if (current) out.get(current)!.end = i;
      current = h[1].trim();
      out.set(current, { start: i, end: lines.length });
    }
  }
  return out;
}

const SECRET_RES = [
  // A keyword followed by a value that is not an ENV_VAR_NAME (no i flag, so the lookahead stays upper case).
  /\b(?:[Pp]ass(?:word|wd)?|PASS(?:WORD|WD)?|[Pp]wd|PWD|[Ss]ecret|SECRET|[Tt]oken|TOKEN|[Aa]pi[_-]?[Kk]ey|API[_-]?KEY)\s*[:=]\s*(?![A-Z][A-Z0-9_]{2,}\b)["']?[^\s"'`|)]{4,}/,
  /\bBearer\s+[A-Za-z0-9._-]{12,}/,
  /\bBasic\s+[A-Za-z0-9+/=]{12,}/,
];

/** Check a profile: front matter, the expected sections, no secrets. */
export function checkProfile(app: string, root = ROOT): { errors: string[]; warnings: string[]; path: string } {
  const path = profilePath(app, root);
  const errors: string[] = [];
  const warnings: string[] = [];
  if (!existsSync(path)) return { errors: [`No profile for "${app}" (${profilePath(app, root, true)}). Create it with \`npm run qa -- profile init --app ${app}\`.`], warnings, path };
  const { data, body } = parseFrontMatter(readText(path));
  if (data.app !== app) errors.push(`front matter app is "${String(data.app)}", expected "${app}"`);
  for (const k of ['base_url', 'stack', 'legacy', 'test_id_attribute', 'updated']) if (data[k] === undefined) errors.push(`front matter has no ${k}`);
  if (data.legacy !== undefined && !['yes', 'no', 'unknown', true, false].includes(data.legacy as string | boolean)) errors.push(`legacy must be yes, no or unknown, got "${String(data.legacy)}"`);
  const have = sections(body);
  for (const s of PROFILE_SECTIONS) if (![...have.keys()].some((h) => h.toLowerCase() === s.toLowerCase())) errors.push(`section "## ${s}" is missing`);
  body.split('\n').forEach((line, i) => {
    if (SECRET_RES.some((re) => re.test(line))) errors.push(`line ${i + 1} looks like it holds a secret value; name the .env variable instead`);
  });
  const selectors = body.slice(body.indexOf('## Stable selectors'));
  if (/xpath=|\/\/[a-z*]+\[/i.test(selectors.split(/^## /m)[1] ?? '') && !/xpath[^|\n]*\|[^|\n]*\b(because|no |only|last resort)/i.test(selectors)) warnings.push('an XPath selector has no reason in "Why this one"');
  if (data.legacy === 'unknown' || data.stack === 'unknown') warnings.push('stack or legacy is still "unknown"; fill them in once you have seen the app');
  return { errors, warnings, path };
}

/** Append a dated bullet to one section of the profile and bump `updated`. */
export function noteProfile(app: string, section: string, text: string, who: string, root = ROOT): string {
  const path = profilePath(app, root);
  if (!existsSync(path)) throw new QaError(`No profile for "${app}". Run \`npm run qa -- profile init --app ${app}\` first.`);
  if (SECRET_RES.some((re) => re.test(text))) throw new QaError('That note looks like it holds a secret value. Name the .env variable instead.');
  const { data, body } = parseFrontMatter(readText(path));
  const have = sections(body);
  const key = [...have.keys()].find((h) => h.toLowerCase() === section.toLowerCase()) ?? [...have.keys()].find((h) => h.toLowerCase().startsWith(section.toLowerCase()));
  if (!key) throw new QaError(`No section "${section}". Sections: ${[...have.keys()].join(', ')}`);
  const lines = body.split('\n');
  const { end } = have.get(key)!;
  let at = end;
  while (at > have.get(key)!.start + 1 && lines[at - 1].trim() === '') at--;
  const date = nowIso().slice(0, 10);
  const entry = text.trim().startsWith('|') ? text.trim() : `- ${date} (${who}): ${text.trim().replace(/\s*\n\s*/g, ' ')}`;
  lines.splice(at, 0, entry);
  writeText(path, withFrontMatter({ ...data, updated: date }, lines.join('\n')));
  return path;
}

/** Env for Playwright from the profile (TEST_ID_ATTRIBUTE), so tests and snapshots use the app's test ids. */
export function profileEnv(app: string | undefined, root = ROOT): Record<string, string> {
  if (!app) return {};
  const path = profilePath(app, root);
  if (!existsSync(path)) return {};
  const { data } = parseFrontMatter(readText(path));
  const attr = typeof data.test_id_attribute === 'string' ? data.test_id_attribute.trim() : '';
  return attr && attr !== 'none' && attr !== 'unknown' ? { TEST_ID_ATTRIBUTE: attr } : {};
}
