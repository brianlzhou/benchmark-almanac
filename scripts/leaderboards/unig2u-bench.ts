import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { cleanCell, parseHtmlTables, firstNum, guardSnapshot, isRefRow } from '../lib/boards/np-r1-tables.ts';

const SITE = 'https://nssmd.github.io/unig2u.github.io/';

const PARTS: [string, string, number][] = [
  ['realWorldApps', 'Real-world Apps', 1],
  ['mathReasoning', 'Math Reasoning', 2],
  ['stem', 'STEM', 3],
  ['puzzlesGames', 'Puzzles and Games', 4],
  ['chart', 'Chart', 5],
  ['spatialIntel', 'Spatial Intelligence', 6],
  ['perceptionReasoning', 'Perception Reasoning', 7],
];

export default {
  benchmark: 'unig2u-bench',
  static: 'paper',
  url: SITE,
  feed: SITE,
  terms: 'Evaluation scores reported on the official UniG2U-Bench project leaderboard (arXiv:2603.03241).',
  headline: 'Overall accuracy (%) across seven multimodal generation-to-understanding domains from the official UniG2U-Bench project page.',
  parts: Object.fromEntries(PARTS.map(([k, label]) => [k, label])),
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchText(SITE);
    const tables = parseHtmlTables(html);
    const t = tables.find(
      (g) => g.length >= 25 && /^Model$/i.test(g[0]?.[0] ?? '') && /Real-world Apps/i.test(g[0]?.[1] ?? '') && /^Overall/i.test(g[0]?.[8] ?? ''),
    );
    if (!t) throw new Error('unig2u-bench: main leaderboard table not found');
    const seen = new Set<string>();
    const rows: LeaderboardRow[] = [];
    for (const r of t.slice(1)) {
      if (r.length < 9) continue;
      const raw = cleanCell(r[0] ?? '').replace(/\*+$/g, '').trim();
      if (!raw || isRefRow(raw)) continue;
      const score = firstNum(r[8]);
      if (score === undefined) continue;
      let model = raw;
      let setting: string | undefined;
      const sm = raw.match(/^(.*?)\s*\((direct|stepwise|text|gen|cot|unified)\)\s*$/i);
      if (sm) {
        model = sm[1].trim();
        setting = sm[2].toLowerCase();
      }
      const key = `${model.toLowerCase()}||${setting ?? ''}`;
      if (seen.has(key)) continue;
      seen.add(key);
      const metrics: Record<string, number> = {};
      for (const [k, , col] of PARTS) {
        const v = firstNum(r[col]);
        if (v !== undefined) metrics[k] = v;
      }
      rows.push({ model: guardSnapshot(model), ...(setting ? { setting } : {}), score, metrics });
    }
    if (rows.length < 25) throw new Error(`unig2u-bench: expected >=25 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
