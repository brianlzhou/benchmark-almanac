// Autocast evaluates real-world event forecasting across True/False, multiple-choice, and numerical questions using temporally gated news context.
// Table 2 of the benchmark-introducing paper publishes combined Autocast scores for 12 language models across UnifiedQA, T5, FiD Static, and FiD Temporal families.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperHtml } from '../lib/boards/arxiv-throttled.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';
import { flatInlinePaperTables } from '../lib/boards/pb-ac-tables.ts';
import { num } from '../lib/html.ts';

const FEED = 'https://arxiv.org/html/2206.15474';

const board: Leaderboard = {
  benchmark: 'autocast',
  static: 'paper',
  url: 'https://arxiv.org/abs/2206.15474',
  feed: FEED,
  terms: 'Published by the authors on arXiv at https://arxiv.org/abs/2206.15474 with robots.txt allowing HTML access.',
  headline: 'Published combined Autocast forecasting score across T/F, MCQ, and numerical questions (Table 2)',
  stats: {
    tf: { name: 'T/F accuracy', unit: '%', better: 'higher' },
    mcq: { name: 'MCQ accuracy', unit: '%', better: 'higher' },
    numerical: { name: 'Numerical error', unit: 'score', better: 'lower' },
  },
  async fetch() {
    const html = await paperHtml(FEED);
    const tables = flatInlinePaperTables(html);
    const t = tables.find(
      tbl => tbl[0]?.[0] === 'Model' && tbl[0]?.includes('T/F') && tbl[0]?.includes('Score'),
    );
    if (!t) throw new Error('Autocast Table 2 not found');

    const rows: LeaderboardRow[] = [];
    for (const r of t.slice(1)) {
      const base = (r[0] ?? '').trim();
      const params = (r[1] ?? '').trim();
      if (!base || /^(?:Random|Human)/i.test(base)) continue;
      const score = num(r[5]);
      if (score === undefined) continue;
      const tf = num(r[2]);
      const mcq = num(r[3]);
      const numerical = num(r[4]);
      const model = params && params !== '–' && params !== '-' ? `${base} (${params})` : base;
      const metrics: Record<string, number> = {};
      if (tf !== undefined) metrics.tf = tf;
      if (mcq !== undefined) metrics.mcq = mcq;
      if (numerical !== undefined) metrics.numerical = numerical;
      rows.push({ model, score, metrics });
    }
    return checked(rows);
  },
};

export default board;
