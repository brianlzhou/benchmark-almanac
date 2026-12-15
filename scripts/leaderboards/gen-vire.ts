import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, parseLtxTables, firstNum, guardSnapshot, isRefRow, round } from '../lib/boards/pb2-ax8-tables.ts';

const ARXIV = '2511.13853';

const MODEL_MAP: Record<string, string> = {
  'Seedance-1.0-Lite': 'Seedance 1.0 Lite',
  'Seedance-1.0-Pro': 'Seedance 1.0 Pro',
};

export default {
  benchmark: 'gen-vire',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from Gen-ViRe (arXiv:${ARXIV}, arXiv.org perpetual non-exclusive license) HTML Table 1.`,
  aliases: {
    'Seedance 1.0 Lite': 'seedance-v1-lite',
    'Seedance 1.0 Pro': 'seedance-v1-pro',
  },
  parts: {
    abstract: { name: 'Abstract', group: 'Dimension' },
    algorithmicLogical: { name: 'Algorithmic & Logical', group: 'Dimension' },
    analogy: { name: 'Analogy', group: 'Dimension' },
    perceptual: { name: 'Perceptual', group: 'Dimension' },
    planning: { name: 'Planning', group: 'Dimension' },
    spatioTemporal: { name: 'Spatio-Temporal', group: 'Dimension' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const t = parseLtxTables(html).find((x) => /Table 1\b/i.test(x.caption) && /reasoning categories/i.test(x.caption));
    if (!t) throw new Error('gen-vire: Table 1 not found');

    const rows: LeaderboardRow[] = [];
    for (const r of t.rows.slice(1)) {
      const raw = (r[0] ?? '').trim();
      if (!raw || isRefRow(raw)) continue;
      const avg = firstNum(r[2]);
      if (avg === undefined) continue;
      const metrics: Record<string, number> = {};
      const keys = ['abstract', 'algorithmicLogical', 'analogy', 'perceptual', 'planning', 'spatioTemporal'];
      for (let i = 0; i < keys.length; i++) {
        const v = firstNum(r[3 + i]);
        if (v !== undefined) metrics[keys[i]] = round(v, 3);
      }
      rows.push({
        model: guardSnapshot(MODEL_MAP[raw] ?? raw),
        score: round(avg, 3),
        metrics,
      });
    }
    if (rows.length < 7) throw new Error(`gen-vire: expected >=7 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
