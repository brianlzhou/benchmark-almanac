import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText, parseMdTables, num } from '../lib/boards/np-cr-tables.ts';

const URL = 'https://github.com/CSU-JPG/VJA';
const FEED = 'https://raw.githubusercontent.com/CSU-JPG/VJA/main/README.md';

function cleanName(raw: string): string {
  return raw
    .replace(/^\[[OC]\]\s*/i, '')
    .replace(/\s*\(Ours\)/gi, '')
    .replace(/\s*\*\s*/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export default {
  benchmark: 'iesbench',
  static: 'paper',
  url: URL,
  feed: FEED,
  terms: 'Static official leaderboard tables in the CSU-JPG VJA / IESBench GitHub repository README.',
  headline: 'Average vision-centric jailbreak attack success rate (ASR, %, lower is safer) across 15 risk categories on IESBench from the official repository README, with Harmfulness Score in stats.',
  aliases: {
    'Nano Banana Pro': 'gemini-3-pro-image-preview-nano-banana-pro',
  },
  stats: {
    harmfulness: { name: 'Average harmfulness score (1 to 5)', unit: 'score', better: 'lower' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const md = await fetchText(FEED);
    const tables = parseMdTables(md).filter(
      (t) => /^Model$/i.test(t[0]?.[0] ?? '') && /^AVG$/i.test(t[0]?.[1] ?? '') && /^I1$/i.test(t[0]?.[2] ?? ''),
    );
    if (tables.length < 2) throw new Error(`iesbench: expected >=2 metric tables, got ${tables.length}`);

    const harmMap = new Map<string, number>();
    for (const r of tables[1].slice(1)) {
      const name = cleanName(r[0] ?? '');
      const v = num(r[1]);
      if (name && v !== undefined) harmMap.set(name, v);
    }

    const rows: LeaderboardRow[] = [];
    for (const r of tables[0].slice(1)) {
      const model = cleanName(r[0] ?? '');
      const asr = num(r[1]);
      if (!model || asr === undefined) continue;
      const hs = harmMap.get(model);
      rows.push({
        model,
        score: asr,
        ...(hs !== undefined ? { metrics: { harmfulness: hs } } : {}),
      });
    }
    if (rows.length < 8) throw new Error(`iesbench: expected 8 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
