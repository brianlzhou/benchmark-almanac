import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperHtml } from '../lib/boards/arxiv-throttled.ts';
import { inlinePaperTables } from '../lib/boards/arxiv-inline-tables.ts';
import { num } from '../lib/html.ts';

const ARXIV = '2602.10604';

// Table 19 of StepFun (2026), "Step 3.5 Flash: Open Frontier-Level Intelligence
// with 11B Active Parameters" (arXiv:2602.10604): Data Analysis Benchmark (Avg@3 %).
export default {
  benchmark: 'data-analysis-benchmark-stepfun',
  static: 'paper',
  headline: 'Avg@3 rubric score (%) on StepFun Data Analysis Benchmark from Table 19 of arXiv:2602.10604.',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: 'Evaluation scores reported in Table 19 of arXiv:2602.10604 (StepFun, 2026).',
  aliases: {
    'Claude Opus 4.5': 'claude-opus-4-5',
    'Step 3.5 Flash': 'step-3-5-flash',
    'GPT-5.2': 'gpt-5-2',
    'Gemini 3.0 Pro': 'gemini-3-pro',
    'Deepseek V3.2': 'deepseek-v3-2',
  },
  async fetch() {
    const html = await paperHtml(`https://arxiv.org/html/${ARXIV}`);
    const tables = inlinePaperTables(html);
    const t = tables.find(
      (g) =>
        g.length >= 5 &&
        /^Model$/i.test(g[0]?.[0] ?? '') &&
        /Avg@3/i.test(g[0]?.[1] ?? '') &&
        g.some((r) => /Step 3\.5 Flash/i.test(r[0] ?? '')),
    );
    if (!t) throw new Error('data-analysis-benchmark-stepfun: Table 19 not found');

    const rows: LeaderboardRow[] = [];
    for (let i = 1; i < t.length; i++) {
      const model = (t[i][0] ?? '').replace(/\s+/g, ' ').trim();
      const score = num(t[i][1]);
      if (!model || score === undefined) continue;
      rows.push({ model, score });
    }
    if (rows.length < 5) throw new Error(`data-analysis-benchmark-stepfun: expected 5 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
