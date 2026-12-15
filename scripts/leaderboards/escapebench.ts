// EscapeBench: creative reasoning and unconventional tool use in room-escape game environments.
// Reads the live official leaderboard Markdown table from qiancheng0/EscapeBench README.md.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { num } from '../lib/html.ts';
import { markdownTables } from '../lib/boards/github-markdown.ts';

const URL = 'https://github.com/qiancheng0/EscapeBench/tree/main?tab=readme-ov-file#-leaderboard';
const FEED = 'https://raw.githubusercontent.com/qiancheng0/EscapeBench/main/README.md';

const UNDATED = /^(?:claude-3\.5-sonnet|gpt-4o|gemini-1\.5-pro|ministral)$/i;

const board: Leaderboard = {
  benchmark: 'escapebench',
  url: URL,
  feed: FEED,
  headline: 'Mean Hint Usage required to complete EscapeBench room-escape games (lower is better), with Total Steps reported in stats.',
  terms: 'Public GitHub repository README published by the EscapeBench authors.',
  stats: {
    totalSteps: { name: 'Total steps', unit: 'count', better: 'lower' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const md = await fetchText(FEED);
    const tbl = markdownTables(md).find(
      (t) => t[0]?.some((c) => /Hint Usage/i.test(c)) && t[0]?.some((c) => /Total Steps/i.test(c)),
    );
    if (!tbl) throw new Error('EscapeBench leaderboard table not found');

    const rows: LeaderboardRow[] = [];
    for (const r of tbl.slice(1)) {
      if (r.length < 4) continue;
      const raw = r[1]?.replace(/\*\*/g, '').trim();
      const hints = num(r[2]);
      if (!raw || hints === undefined) continue;
      const steps = num(r[3]);
      const model = UNDATED.test(raw) ? `${raw} (snapshot unspecified)` : raw;
      rows.push({
        model,
        score: hints,
        ...(steps !== undefined ? { metrics: { totalSteps: steps } } : {}),
      });
    }
    if (rows.length < 8) throw new Error(`EscapeBench returned too few rows: ${rows.length}`);
    return rows;
  },
};

export default board;
