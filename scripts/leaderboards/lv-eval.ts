// The source reports no overall score. The headline is the plain mean of the 5 context-length accuracies (16K to 256K), computed by this importer.
// Reads the Overall Result table and companion endpoint table from the official infinigence/LVEval README.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { num } from '../lib/html.ts';
import { markdownTables } from '../lib/boards/github-markdown.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';

const FEED = 'https://raw.githubusercontent.com/infinigence/LVEval/main/README.md';
const r2 = (v: number) => Math.round(v * 100) / 100;

const board: Leaderboard = {
  benchmark: 'lv-eval',
  url: 'https://github.com/infinigence/LVEval',
  feed: FEED,
  static: 'paper',
  terms: 'Public official results published by the authors in the infinigence/LVEval repository on GitHub.',
  headline: 'The README reports five context-length columns without an aggregate, so this is the plain mean of accuracies across 16K, 32K, 64K, 128K, and 256K.',
  parts: {
    len16k: '16K',
    len32k: '32K',
    len64k: '64K',
    len128k: '128K',
    len256k: '256K',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const all = markdownTables(await fetchText(FEED));
    const table = all.find((t) => t[0]?.[0] === 'Model Name' && /16k/i.test(t[0]?.[1] ?? ''));
    const names = all.find((t) => t[0]?.some((h) => /HuggingFace|Endpoint/i.test(h)));
    if (!table) throw new Error('Missing LV-Eval overall table');
    const ids = new Map(names?.slice(1).map((r) => [r[0], r[3]]) ?? []);
    const keys = ['len16k', 'len32k', 'len64k', 'len128k', 'len256k'];
    const rows: LeaderboardRow[] = [];
    for (const r of table.slice(1)) {
      const model = (ids.get(r[0]) || r[0])?.trim();
      if (!model) continue;
      const vals = keys.map((_, i) => num(r[i + 1]));
      if (vals.some((v) => v === undefined)) continue;
      const metrics = Object.fromEntries(keys.map((k, i) => [k, vals[i]!]));
      const score = r2((vals as number[]).reduce((a, b) => a + b, 0) / vals.length);
      rows.push({ model, score, metrics });
    }
    return checked(rows, 8);
  },
};

export default board;
