import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperHtml } from '../lib/boards/arxiv-throttled.ts';
import { paperTables, grid } from '../lib/boards/arxiv-span-tables.ts';
import { num } from '../lib/html.ts';

const ARXIV = '2601.07022';

export default {
  benchmark: 'ko-aime-2024-upstage',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: 'Model specifications from Table 2 and evaluation scores from Table 5 of arXiv:2601.07022 (Upstage Solar Open, 2026).',
  headline: 'Ko-AIME 2024 Korean math competition accuracy (%) from Table 5 of the Solar Open technical report (arXiv:2601.07022).',
  stats: {
    activeParams: { name: 'Active parameters per token', unit: 'billions' },
  },
  aliases: {
    'Solar Open': 'solar-open-100b',
    'gpt-oss-120b': 'gpt-oss-120b',
    'GLM-4.5-Air': 'glm-4-5-air',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await paperHtml(`https://arxiv.org/html/${ARXIV}`);
    const tables = paperTables(html).map(grid);
    const t = tables.find((g) => g.some((r) => /Ko-AIME 2024/i.test(r[1] ?? '')));
    if (!t) throw new Error('ko-aime-2024-upstage: Table 5 not found');
    const row = t.find((r) => /Ko-AIME 2024/i.test(r[1] ?? ''))!;
    const specs: Array<{ col: number; model: string; setting?: string }> = [
      { col: 2, model: 'Solar Open' },
      { col: 3, model: 'gpt-oss-120b', setting: 'high' },
      { col: 4, model: 'gpt-oss-120b', setting: 'medium' },
      { col: 5, model: 'GLM-4.5-Air' },
    ];
    const architecture = tables.find((g) => g[0]?.join('|') === 'Hyperparameter|Value' && g[1]?.[0] === 'Total Parameters');
    const billions = (value: string | undefined) => {
      const m = value?.match(/^(\d+(?:\.\d+)?)B$/);
      if (!m) throw new Error('Ko-AIME: expected size in billions');
      return Number(m[1]);
    };
    // Table 2 specifies Solar Open precisely. Table 5 uses shorthand (102B)
    // and provides sizes for the comparison models in its second header row.
    const solarSize = billions(architecture?.[1]?.[1]);
    const activeParams = billions(architecture?.find((v) => v[0] === 'Active Parameters per Token')?.[1]);
    const rows: LeaderboardRow[] = [];
    for (const sp of specs) {
      const score = num(row[sp.col]);
      if (t[0][sp.col] !== sp.model) throw new Error('Ko-AIME model column changed');
      const spec = t[1][sp.col].match(/^\((\d+(?:\.\d+)?B)(?:, (high|medium))?\)$/);
      if (!spec || spec[2] !== sp.setting) throw new Error('Ko-AIME header changed');
      const solar = sp.model === 'Solar Open';
      if (score !== undefined) rows.push({
        model: sp.model, ...(sp.setting ? { setting: sp.setting } : {}), score,
        params: solar ? solarSize : billions(spec[1]),
        ...(solar ? { metrics: { activeParams } } : {}),
      });
    }
    if (rows.length !== 4) throw new Error(`ko-aime-2024-upstage: expected 4 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
