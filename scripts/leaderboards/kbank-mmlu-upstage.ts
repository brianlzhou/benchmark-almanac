import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperHtml } from '../lib/boards/arxiv-throttled.ts';
import { paperTables, grid } from '../lib/boards/arxiv-span-tables.ts';
import { num } from '../lib/html.ts';

const ARXIV = '2607.20062';
const MODELS = ['Solar Open 2', 'Solar Open 1', 'MiMo-V2.5', 'DeepSeek-V4-Flash', 'Claude Haiku 4.5', 'GPT-5.4 mini'];

export default {
  benchmark: 'kbank-mmlu-upstage',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: 'Evaluation scores reported in Table 4 of arXiv:2607.20062 (Upstage, 2026).',
  headline: 'KBank-MMLU Korean banking and finance accuracy (%) from the Solar Open 2 technical report (arXiv:2607.20062).',
  aliases: {
    'Solar Open 2': 'solar-open-2',
    'Solar Open 1': 'solar-open-100b',
    'MiMo-V2.5': 'mimo-v2-5',
    'DeepSeek-V4-Flash': 'deepseek-v4-flash',
    'Claude Haiku 4.5': 'claude-haiku-4-5',
    'GPT-5.4 mini': 'gpt-5-4-mini',
  },
  stats: {
    activeParams: { name: 'Active parameters per token', unit: 'billions', note: 'Active portion of the mixture of experts, from the model column in Table 4.' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await paperHtml(`https://arxiv.org/html/${ARXIV}`);
    const tables = paperTables(html).map(grid);
    const t = tables.find((g) => g.some((r) => /KBank-MMLU/i.test(r[0] ?? '')));
    if (!t) throw new Error('kbank-mmlu-upstage: Korean benchmark table not found');
    const row = t.find((r) => /KBank-MMLU/i.test(r[0] ?? ''))!;
    const rows: LeaderboardRow[] = [];
    for (let i = 0; i < MODELS.length; i++) {
      const score = num(row[i + 1]);
      if (score === undefined) continue;
      // Table 4 reverses the order of the Solar models in Table 1. Require the actual result header.
      const label = t[0]?.[i + 1];
      const size = label === MODELS[i] ? t[1]?.[i + 1]?.match(/^(\d+(?:\.\d+)?)B-A(\d+(?:\.\d+)?)B(?:, max)?$/) : undefined;
      rows.push({
        model: MODELS[i],
        score,
        ...(size ? { params: Number(size[1]), metrics: { activeParams: Number(size[2]) } } : {}),
      });
    }
    if (rows.length !== 6) throw new Error(`kbank-mmlu-upstage: expected 6 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
