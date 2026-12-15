// NanoGPT Expenditure Horizon (METR): budget (USD) at which human contributors become more cost-effective than AI agents
// optimizing NanoGPT training speedruns. Headline is the medium ($2.5K/1%) human speedup cost rate; easy and hard in parts.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { num, tables } from '../lib/html.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';

const PAGE = 'https://metr.org/blog/2026-07-21-expenditure-horizon/';

const board: Leaderboard = {
  benchmark: 'nanogpt-expenditure-horizon-metr',
  static: 'paper',
  url: PAGE,
  feed: PAGE,
  headline: 'Expenditure horizon at $2.5K/1% (medium) human speedup cost rate (USD)',
  terms: 'Published by METR on metr.org; source attribution applies.',
  aliases: {
    'Opus-4.8': 'claude-opus-4-8',
  },
  parts: {
    easy1k: { name: '$1K/1% (easy)', group: 'Human cost rate' },
    hard10k: { name: '$10K/1% (hard)', group: 'Human cost rate' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchText(PAGE);
    const t = tables(html).find(
      (tbl) => tbl[0]?.some((c) => /\$2\.5K\/1%/i.test(c.text)) && tbl[0]?.some((c) => /\$10K\/1%/i.test(c.text)),
    );
    if (!t) throw new Error('METR expenditure horizon table not found');
    const rows: LeaderboardRow[] = [];
    for (const r of t.slice(1)) {
      const model = r[0]?.text.trim();
      const easy = num(r[1]?.text);
      const medium = num(r[2]?.text);
      const hard = num(r[3]?.text);
      if (!model || medium === undefined) continue;
      const metrics: Record<string, number> = {};
      if (easy !== undefined) metrics.easy1k = easy;
      if (hard !== undefined) metrics.hard10k = hard;
      rows.push({
        model,
        score: medium,
        date: '2026-07-21',
        metrics: Object.keys(metrics).length ? metrics : undefined,
      });
    }
    return checked(rows, 2);
  },
};

export default board;
