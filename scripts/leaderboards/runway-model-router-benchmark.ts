// Runway Model Router Benchmark: overall usable rate and cost per clip table across 250 prompts.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { tables, num } from '../lib/html.ts';

const PAGE = 'https://runway.com/news/developers/evaluating-runway-model-router';

const board: Leaderboard = {
  benchmark: 'runway-model-router-benchmark',
  static: 'paper',
  url: PAGE,
  feed: `${PAGE} (overall results table)`,
  terms: 'Public Runway developer evaluation post. Benchmark Almanac credits Runway and links the source.',
  async fetch(): Promise<LeaderboardRow[]> {
    const all = tables(await fetchText(PAGE));
    const t = all.find((tbl) => tbl[0]?.some((c) => c.text === 'Usable Rate') && tbl.some((r) => r[0]?.text.includes('Seedance 2.5')));
    if (!t) throw new Error('Runway Model Router overall table missing');
    const rows: LeaderboardRow[] = [];
    for (const r of t.slice(1)) {
      const raw = r[0]?.text.trim();
      const score = num(r[1]?.text);
      const cost = num(r[2]?.text);
      if (!raw || score === undefined) continue;
      const isBaseline = /Baseline \(Seedance 2\.5\)/i.test(raw);
      const model = isBaseline ? 'Seedance 2.5' : `Runway Model Router (${raw})`;
      const selected = r[4]?.text.trim();
      const multi = !isBaseline && selected ? [...selected.matchAll(/([A-Za-z0-9 .-]+?)\s*\(\d+%\)/g)].map((m) => m[1].trim()) : [];
      rows.push({
        model,
        score,
        cost,
        models: multi.length > 1 ? multi : undefined,
      });
    }
    if (!rows.length) throw new Error('Runway Model Router rows missing');
    return rows;
  },
};

export default board;
