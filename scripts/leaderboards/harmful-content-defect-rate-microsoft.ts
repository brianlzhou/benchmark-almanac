import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperHtml } from '../lib/boards/arxiv-throttled.ts';
import { paperTables, grid } from '../lib/boards/arxiv-span-tables.ts';
import { num } from '../lib/html.ts';

const ARXIV = '2503.01743';

export default {
  benchmark: 'harmful-content-defect-rate-microsoft',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: 'Evaluation scores reported in the speech safety defect-rate table of arXiv:2503.01743 (Microsoft Phi-4-Mini Technical Report, 2025).',
  headline: 'Average harmful content defect rate (%, lower is better) across Violence, Sexual, Self-Harm, and Hateful categories from arXiv:2503.01743.',
  aliases: {
    'Phi-4-Multimodal': 'phi-4-multimodal',
  },
  parts: {
    violence: 'Violence',
    sexual: 'Sexual',
    selfHarm: 'Self-Harm',
    hateful: 'Hateful',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await paperHtml(`https://arxiv.org/html/${ARXIV}`);
    const tables = paperTables(html).map(grid);
    const t = tables.find(
      (g) => /Defect Rate/i.test(g[0]?.[0] ?? '') && /Phi-4-Multimodal/i.test(g[0]?.[1] ?? '') && g.some((r) => /^Average$/i.test((r[0] ?? '').trim())),
    );
    if (!t) throw new Error('harmful-content-defect-rate-microsoft: defect rate table not found');
    const get = (label: RegExp, col: number) => num(t.find((r) => label.test((r[0] ?? '').trim()))?.[col]);
    const rows: LeaderboardRow[] = [];
    for (const [col, model] of [[1, 'Phi-4-Multimodal'], [2, 'GPT-4o (snapshot unspecified)']] as const) {
      const avg = get(/^Average$/i, col);
      if (avg === undefined) continue;
      const metrics: Record<string, number> = {};
      const v = get(/^Violence$/i, col); if (v !== undefined) metrics.violence = v;
      const s = get(/^Sexual$/i, col); if (s !== undefined) metrics.sexual = s;
      const sh = get(/^Self-Harm$/i, col); if (sh !== undefined) metrics.selfHarm = sh;
      const h = get(/^Hateful$/i, col); if (h !== undefined) metrics.hateful = h;
      rows.push({ model, score: avg, metrics });
    }
    if (rows.length !== 2) throw new Error(`harmful-content-defect-rate-microsoft: expected 2 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
