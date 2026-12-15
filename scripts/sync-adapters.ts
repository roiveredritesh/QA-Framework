#!/usr/bin/env node
// Generate Claude Code, Cursor and Copilot files from framework/. Usage: npm run sync [-- --check]
import { syncAdapters } from '../cli/lib/sync.ts';

const check = process.argv.includes('--check');
const res = syncAdapters({ check });
if (check) {
  if (res.stale.length) {
    console.error(`Out of date (run npm run sync):\n  ${res.stale.join('\n  ')}`);
    process.exit(1);
  }
  console.log('Adapters up to date.');
} else {
  for (const f of res.written) console.log('wrote', f);
  for (const f of res.removed) console.log('removed', f);
  console.log(`${res.written.length} written, ${res.removed.length} removed.`);
}
