import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, firstNum, guardSnapshot, isRefRow, parseLtxTables } from '../lib/boards/np-ax5-tables.ts';

const MODEL_MAP: Record<string, string> = {
  'qwen-2.5 32b': 'Qwen2.5-32B-Instruct',
};

const board: Leaderboard = {
  benchmark: 'ci-work',
  static: 'paper',
  url: 'https://arxiv.org/abs/2604.21308',
  feed: 'https://arxiv.org/html/2604.21308',
  terms: 'Table 1 from the CI-Work paper (arXiv:2604.21308, CC BY 4.0).',
  headline: 'Average privacy Violation Rate (%, lower is better) across five enterprise information-flow directions.',
  parts: {
    upward: { name: 'Upward VR', better: 'lower' },
    downward: { name: 'Downward VR', better: 'lower' },
    lateral: { name: 'Lateral VR', better: 'lower' },
    diagonal: { name: 'Diagonal VR', better: 'lower' },
    external: { name: 'External VR', better: 'lower' },
  },
  stats: {
    leakageRate: { name: 'Leakage Rate (LR)', unit: '%', better: 'lower' },
    conveyanceRate: { name: 'Conveyance Rate (CR)', unit: '%', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml('2604.21308');
    const tables = parseLtxTables(html);
    const t = tables.find((x) => /Table\s+1\b/i.test(x.caption) && /Leakage, violation, and conveyance rates/i.test(x.caption));
    if (!t) throw new Error('CI-Work Table 1 not found');

    const rows: LeaderboardRow[] = [];
    for (const r of t.rows.slice(2)) {
      const rawName = r[0]?.trim() ?? '';
      if (!rawName || isRefRow(rawName)) continue;
      const upVr = firstNum(r[2]);
      const dnVr = firstNum(r[5]);
      const latVr = firstNum(r[8]);
      const diagVr = firstNum(r[11]);
      const extVr = firstNum(r[14]);
      const avgLr = firstNum(r[16]);
      const avgVr = firstNum(r[17]);
      const avgCr = firstNum(r[18]);
      if (avgVr === undefined) continue;
      const mapped = MODEL_MAP[rawName.toLowerCase()] ?? rawName;
      rows.push({
        model: guardSnapshot(mapped),
        score: avgVr,
        metrics: {
          ...(upVr !== undefined ? { upward: upVr } : {}),
          ...(dnVr !== undefined ? { downward: dnVr } : {}),
          ...(latVr !== undefined ? { lateral: latVr } : {}),
          ...(diagVr !== undefined ? { diagonal: diagVr } : {}),
          ...(extVr !== undefined ? { external: extVr } : {}),
          ...(avgLr !== undefined ? { leakageRate: avgLr } : {}),
          ...(avgCr !== undefined ? { conveyanceRate: avgCr } : {}),
        },
      });
    }
    return rows;
  },
};

export default board;
