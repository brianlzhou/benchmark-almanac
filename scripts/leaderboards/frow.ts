import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, parseLtxTablesRaw, firstNum, guardSnapshot, isRefRow, round } from '../lib/boards/np-ax7-tables.ts';

const ARXIV = '2512.10384';

const MODEL_MAP: Record<string, string> = {
  'InternVL 2.5-8B': 'InternVL2.5-8B',
  'InternVL 2.5-8B*': 'InternVL2.5-8B (FROW-FT)',
  'LLaVA 1.5-7B': 'LLaVA-1.5-7B',
  'LLaVA 1.5-7B*': 'LLaVA-1.5-7B (FROW-FT)',
  'GLM v plus': 'GLM-4V-Plus',
  'Doubao 1.5 vision pro': 'Doubao-1.5-Vision-Pro',
  'Step 1v': 'Step-1V',
  'Hunyuan vision': 'Hunyuan-Vision',
  'Qwen-VL-chat-78B': 'Qwen-VL-Chat-78B',
};

const PARTS_COLS: [number, string, string][] = [
  [2, 'cub', 'CUB-200-2011'],
  [3, 'stanfordDogs', 'Stanford Dogs'],
  [4, 'flowers102', 'Flowers102'],
  [5, 'food101', 'Food101'],
  [6, 'vegfru', 'VegFru'],
  [7, 'aircraft', 'FGVC Aircraft'],
];

export default {
  benchmark: 'frow',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from FROW (arXiv:${ARXIV}) HTML Table 1, licensed under CC BY 4.0.`,
  headline: 'FROW unweighted mean open-world fine-grained visual recognition accuracy (%) across six fine-grained datasets (CUB-200-2011, Stanford Dogs, Flowers102, Food101, VegFru, and FGVC Aircraft) from Table 1.',
  parts: Object.fromEntries(PARTS_COLS.map(([, k, n]) => [k, { name: n, group: 'Dataset' }])),
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const t = parseLtxTablesRaw(html).find((x) => /Table 1\b/i.test(x.caption) && /FROW benchmark/i.test(x.caption));
    if (!t) throw new Error('frow: Table 1 not found');

    const rows: LeaderboardRow[] = [];
    for (const r of t.rows.slice(1)) {
      const raw = (r[1] ?? '').trim();
      if (!raw || isRefRow(raw)) continue;
      const vals: number[] = [];
      const metrics: Record<string, number> = {};
      for (const [col, key] of PARTS_COLS) {
        const v = firstNum(r[col]);
        if (v !== undefined) {
          const rv = round(v, 2);
          metrics[key] = rv;
          vals.push(rv);
        }
      }
      if (vals.length !== 6) continue;
      const mapped = MODEL_MAP[raw];
      rows.push({
        // Table 1 has four unlabeled rows between the two explicit groups.
        ...(r[0] === 'Open Source' ? { open: true } : r[0] === 'Proprietary' ? { open: false } : {}),
        model: mapped ?? guardSnapshot(raw),
        score: round(vals.reduce((a, b) => a + b, 0) / vals.length, 2),
        metrics,
      });
    }
    if (rows.length < 12) throw new Error(`frow: expected >=12 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
