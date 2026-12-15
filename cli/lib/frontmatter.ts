// Front matter for run files. We write a strict subset of YAML that is also easy to parse
// without a YAML library: `key: scalar`, `key: {json flow map}`, and lists as
// `key:` followed by `  - {json}` lines. JSON flow syntax is valid YAML, so any YAML tool
// can still read these files.

export type FrontMatter = Record<string, unknown>;

const FM_RE = /^---\n([\s\S]*?)\n---\n?/;

function parseScalar(raw: string): unknown {
  const v = raw.trim();
  if (v === '') return '';
  if (/^[[{"]/.test(v) || /^(true|false|null|-?\d+(\.\d+)?)$/.test(v)) {
    try {
      return JSON.parse(v);
    } catch {
      return v;
    }
  }
  return v;
}

function formatScalar(v: unknown): string {
  if (v === null || v === undefined) return 'null';
  if (typeof v === 'number' || typeof v === 'boolean') return String(v);
  if (typeof v === 'string') {
    // Plain style when unambiguous, JSON string otherwise.
    if (v !== '' && /^[A-Za-z0-9_./@+-][A-Za-z0-9_ ./@+:()-]*$/.test(v) && !/:\s/.test(v) && !/^(true|false|null|-?\d+(\.\d+)?)$/.test(v) && !/\s$/.test(v)) return v;
    return JSON.stringify(v);
  }
  return JSON.stringify(v);
}

export function parseFrontMatter(text: string): { data: FrontMatter; body: string } {
  const norm = text.replace(/\r\n/g, '\n');
  const m = norm.match(FM_RE);
  if (!m) return { data: {}, body: norm };
  const data: FrontMatter = {};
  let listKey: string | null = null;
  for (const line of m[1].split('\n')) {
    if (!line.trim() || line.trim().startsWith('#')) continue;
    const item = line.match(/^\s+-\s+(.*)$/);
    if (item && listKey) {
      (data[listKey] as unknown[]).push(parseScalar(item[1]));
      continue;
    }
    const kv = line.match(/^([A-Za-z_][\w-]*):\s?(.*)$/);
    if (!kv) continue;
    const value = kv[2].replace(/\s+#.*$/, '');
    if (value.trim() === '') {
      data[kv[1]] = [];
      listKey = kv[1];
    } else {
      data[kv[1]] = parseScalar(value);
      listKey = null;
    }
  }
  return { data, body: norm.slice(m[0].length) };
}

export function formatFrontMatter(data: FrontMatter): string {
  const lines: string[] = [];
  for (const [k, v] of Object.entries(data)) {
    if (Array.isArray(v)) {
      if (v.length === 0) {
        lines.push(`${k}: []`);
        continue;
      }
      lines.push(`${k}:`);
      for (const item of v) lines.push(`  - ${formatScalar(item)}`);
    } else lines.push(`${k}: ${formatScalar(v)}`);
  }
  return `---\n${lines.join('\n')}\n---\n`;
}

export function withFrontMatter(data: FrontMatter, body: string): string {
  return formatFrontMatter(data) + (body.startsWith('\n') ? body : '\n' + body);
}
