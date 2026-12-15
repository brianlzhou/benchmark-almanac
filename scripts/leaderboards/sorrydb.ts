import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText, parseMdTables, num, guardUndated } from '../lib/boards/np-cr-tables.ts';

const URL = 'https://github.com/SorryDB/SorryDB';
const FEED = 'https://raw.githubusercontent.com/SorryDB/SorryDB/master/README.md';

export default {
  benchmark: 'sorrydb',
  static: 'paper',
  url: URL,
  feed: FEED,
  terms: 'Static official evaluation table in the SorryDB GitHub repository README (SorryDB/SorryDB).',
  headline: 'Lean 4 compiler verification Pass@1 rate (%) on SorryDB open formalization sorry obligations from the official repository README, with Pass@32 in stats.',
  aliases: {
    'GPT 5.2': 'gpt-5-2',
    'Claude Opus 4.5': 'claude-opus-4-5',
    'Gemini Flash 3': 'gemini-3-flash',
    'Gemini Pro 3': 'gemini-3-pro',
    'Goedel Prover v2 32B': 'goedel-prover-v2-32b',
  },
  stats: {
    pass32: { name: 'Pass@32 verification rate', unit: '%', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const md = await fetchText(FEED);
    const tbl = parseMdTables(md).find(
      (t) => /^Approach$/i.test(t[0]?.[0] ?? '') && /Pass@1/i.test(t[0]?.[1] ?? ''),
    );
    if (!tbl) throw new Error('sorrydb: results table not found');
    const rows: LeaderboardRow[] = [];
    for (const r of tbl.slice(1)) {
      const raw = (r[0] ?? '').trim();
      const pass1 = num(r[1]);
      if (!raw || pass1 === undefined) continue;
      if (/^(?:Deterministic|General-purpose LLM|Specialized LLM|Iterative|Trivial|Tactics|Combined)$/i.test(raw)) continue;
      let model = raw;
      let setting: string | undefined;
      const sm = raw.match(/^(.+?)\s*\((SC|Agentic)\)$/i);
      if (sm) {
        model = sm[1].trim();
        setting = sm[2] === 'SC' ? 'Self-Consistency' : 'Agentic';
      }
      model = guardUndated(model);
      const pass32 = num(r[2]);
      rows.push({
        model,
        ...(setting ? { setting } : {}),
        score: pass1,
        ...(pass32 !== undefined ? { metrics: { pass32 } } : {}),
      });
    }
    if (rows.length < 10) throw new Error(`sorrydb: expected >=10 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
