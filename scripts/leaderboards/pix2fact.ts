import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, parseLtxTables, firstNum, guardSnapshot, isRefRow, round } from '../lib/boards/np-ax7-tables.ts';

const ARXIV = '2602.00593';

const MODEL_MAP: Record<string, string> = {
  'Doubao-1.8': 'Doubao Seed 1.8',
};

export default {
  benchmark: 'pix2fact',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from Pix2Fact (arXiv:${ARXIV}, CC BY-SA 4.0) HTML Table 1.`,
  headline: 'Pix2Fact original-image accuracy (%) without web search (C1) and with web search (C2) across 1,000 high-resolution visual grounding questions from Table 1, with expert-cropped oracle grounding accuracy (C3, C4) in stats.',
  stats: {
    cropNoSearch: { name: 'C3 Oracle Crop (No Search)', unit: '%', better: 'higher' },
    cropWithSearch: { name: 'C4 Oracle Crop (With Search)', unit: '%', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const t = parseLtxTables(html).find((x) => x.rows[0]?.[0] === 'Models' && /C1 Orig/i.test(x.rows[0]?.[1] ?? ''));
    if (!t) throw new Error('pix2fact: Table 1 not found');
    const rows: LeaderboardRow[] = [];
    for (const r of t.rows.slice(1)) {
      const raw = (r[0] ?? '').trim();
      if (!raw || isRefRow(raw) || /models$/i.test(raw)) continue;
      const c1 = firstNum(r[1]);
      const c2 = firstNum(r[2]);
      const c3 = firstNum(r[3]);
      const c4 = firstNum(r[4]);
      const model = guardSnapshot(MODEL_MAP[raw] ?? raw);
      if (c1 !== undefined) {
        const metrics: Record<string, number> = {};
        if (c3 !== undefined) metrics.cropNoSearch = round(c3, 1);
        rows.push({
          model,
          setting: 'no search',
          score: round(c1, 1),
          ...(Object.keys(metrics).length ? { metrics } : {}),
        });
      }
      if (c2 !== undefined) {
        const metrics: Record<string, number> = {};
        if (c4 !== undefined) metrics.cropWithSearch = round(c4, 1);
        rows.push({
          model,
          setting: 'with search',
          score: round(c2, 1),
          ...(Object.keys(metrics).length ? { metrics } : {}),
        });
      }
    }
    if (rows.length < 18) throw new Error(`pix2fact: expected >=18 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
