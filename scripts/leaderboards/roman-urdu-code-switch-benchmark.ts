// Roman Urdu Code-Switch Benchmark (35 items), read from the author's DEV.to benchmark report.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { tables } from '../lib/html.ts';

const URL = 'https://dev.to/umarshareef0165zxq7/i-tested-whether-ai-actually-understands-how-my-people-talk-1obb';

const board: Leaderboard = {
  benchmark: 'roman-urdu-code-switch-benchmark',
  static: 'paper',
  url: URL,
  feed: URL,
  terms: 'Public benchmark write-up on dev.to; robots.txt allows articles and scores are credited to the author.',
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchText(URL);
    const t = tables(html).find((tbl) => tbl[0]?.[0]?.text === 'Model' && tbl[0]?.[2]?.text === 'Score');
    if (!t) throw new Error('Missing Roman Urdu benchmark score table');
    const date = html.match(/<time[^>]+datetime="(\d{4}-\d{2}-\d{2})/)?.[1] ?? '2026-10-10';
    const rows: LeaderboardRow[] = [];
    for (const r of t.slice(1)) {
      const model = r[0]?.text.trim();
      const pct = r[2]?.text.match(/(\d+(?:\.\d+)?)%/);
      if (!model || !pct) continue;
      const open = /open/i.test(r[1]?.text ?? '') ? true : /closed/i.test(r[1]?.text ?? '') ? false : undefined;
      rows.push({ model, score: Number(pct[1]), date, ...(open !== undefined ? { open } : {}) });
    }
    if (rows.length < 4) throw new Error(`Expected at least 4 Roman Urdu rows, got ${rows.length}`);
    return rows;
  },
};

export default board;
