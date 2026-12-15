import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText, parseMdTables, num, guardUndated } from '../lib/boards/np-cr-tables.ts';

const URL = 'https://github.com/joyjayng/Bongard-OpenWorld';
const FEED = 'https://raw.githubusercontent.com/joyjayng/Bongard-OpenWorld/main/README.md';

export default {
  benchmark: 'bongard-openworld',
  static: 'paper',
  url: URL,
  feed: FEED,
  terms: 'Static paper results table in the official Bongard-OpenWorld GitHub repository README (MIT License, Wu et al., ICLR 2024).',
  headline: 'Average binary classification accuracy (%) across short, long, common-sense, and non-common-sense visual concepts from the official repository README.',
  parts: {
    shortConcept: 'Short concept',
    longConcept: 'Long concept',
    csConcept: 'Common-sense concept',
    nonCsConcept: 'Non-common-sense concept',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const md = await fetchText(FEED);
    const tbl = parseMdTables(md).find((t) => /short concept/i.test(t[0]?.join(' ') ?? '') && /avg/i.test(t[0]?.[7] ?? ''));
    if (!tbl) throw new Error('bongard-openworld: README table not found');
    const rows: LeaderboardRow[] = [];
    for (const r of tbl.slice(1)) {
      const rawMethod = (r[0] ?? '').replace(/\*+/g, '').trim();
      const repr = (r[1] ?? '').trim();
      const aux = (r[2] ?? '').trim();
      if (!rawMethod || /human/i.test(rawMethod)) continue;
      const avg = num(r[7]);
      if (avg === undefined) continue;
      const isFineTuned = /fine-tuned/i.test(rawMethod);
      const base = isFineTuned ? 'ChatGPT-Fine-Tuned' : guardUndated(rawMethod);
      const isBlend = repr && repr !== 'N/A' && /^(?:ChatGPT|GPT-4|OpenFlamingo|Otter|Neuro-Symbolic)/i.test(rawMethod);
      const model = isBlend ? `${base} + ${repr}` : base;
      const setting = !isBlend && repr && repr !== 'N/A' ? (aux && aux !== 'N/A' && /10004|✓|✔/.test(aux) ? `${repr}, aux task` : repr) : undefined;
      const metrics: Record<string, number> = {};
      const c1 = num(r[3]); if (c1 !== undefined) metrics.shortConcept = c1;
      const c2 = num(r[4]); if (c2 !== undefined) metrics.longConcept = c2;
      const c3 = num(r[5]); if (c3 !== undefined) metrics.csConcept = c3;
      const c4 = num(r[6]); if (c4 !== undefined) metrics.nonCsConcept = c4;
      rows.push({
        model,
        ...(isBlend ? { models: [base, repr] } : {}),
        ...(setting ? { setting } : {}),
        score: avg,
        metrics,
      });
    }
    if (rows.length < 10) throw new Error(`bongard-openworld: expected >=10 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
