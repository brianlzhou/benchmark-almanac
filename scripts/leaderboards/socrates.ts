// SoCRATES evaluates conflict mediation across 600 scenarios in eight domains using topic-localized consensus gain, intervention timeliness, and intervention effectiveness.
// Table 3 of the benchmark-introducing paper publishes domain-averaged Consensus Gain, Intervention Timeliness, and Intervention Effectiveness for eight mediator LLMs.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperHtml } from '../lib/boards/arxiv-throttled.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';
import { flatInlinePaperTables } from '../lib/boards/pb-ac-tables.ts';
import { num } from '../lib/html.ts';

const FEED = 'https://arxiv.org/html/2606.05563';

// Exact checkpoint identities from Table 4 (Backbone LLM configurations for SoCRATES).
const MODEL_MAP: Record<string, string> = {
  'Gemini-3.1-FL': 'Gemini 3.1 Flash Lite',
  'GPT-5.4-mini': 'GPT-5.4 mini',
  'DeepSeek-V3.2': 'DeepSeek-V3.2',
  'Qwen3-235B': 'Qwen3-235B-A22B-Instruct-2507',
  'Nemotron-3-120B': 'Nemotron-3-Super-120B-A12B',
  'Solar-Pro-3': 'Solar Pro 3',
  'Gemma-4-26B': 'Gemma 4 26B A4B',
  'Qwen3-30B': 'Qwen3-30B-A3B-Instruct-2507',
};

const board: Leaderboard = {
  benchmark: 'socrates',
  static: 'paper',
  url: 'https://arxiv.org/abs/2606.05563',
  feed: FEED,
  terms: 'Published by the authors on arXiv at https://arxiv.org/abs/2606.05563 with robots.txt allowing HTML access.',
  aliases: {
    'Nemotron-3-Super-120B-A12B': 'nemotron-3-super',
  },
  headline: 'Average Consensus Gain across all 8 SoCRATES mediation domains (Table 3)',
  stats: {
    timeliness: { name: 'Intervention timeliness', unit: 'score', better: 'higher' },
    effectiveness: { name: 'Intervention effectiveness', unit: 'score', better: 'higher' },
  },
  async fetch() {
    const html = await paperHtml(FEED);
    const tables = flatInlinePaperTables(html);
    const t = tables.find(
      tbl => tbl[0]?.includes('Consensus Gain') && tbl[0]?.includes('Intervention Timeliness'),
    );
    if (!t) throw new Error('SoCRATES Table 3 not found');

    const timeCol = t[0].findIndex((h, c) => h === 'Intervention Timeliness' && t[1][c] === 'Avg.');
    const effCol = t[0].findIndex((h, c) => h === 'Intervention Effectiveness' && t[1][c] === 'Avg.');
    const consCol = t[0].findIndex((h, c) => h === 'Consensus Gain' && t[1][c] === 'Avg.');
    if (timeCol < 0 || effCol < 0 || consCol < 0) throw new Error('SoCRATES Avg columns not found');

    const rows: LeaderboardRow[] = [];
    for (const r of t.slice(2)) {
      const shortName = (r[1] ?? '').trim();
      if (!shortName || /^Average$/i.test(shortName)) continue;
      const score = num(r[consCol]);
      if (score === undefined) continue;
      const timeliness = num(r[timeCol]);
      const effectiveness = num(r[effCol]);
      const metrics: Record<string, number> = {};
      if (timeliness !== undefined) metrics.timeliness = timeliness;
      if (effectiveness !== undefined) metrics.effectiveness = effectiveness;
      rows.push({
        model: MODEL_MAP[shortName] ?? shortName,
        score,
        metrics,
      });
    }
    return checked(rows);
  },
};

export default board;
