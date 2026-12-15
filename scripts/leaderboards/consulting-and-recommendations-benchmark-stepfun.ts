import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperHtml } from '../lib/boards/arxiv-throttled.ts';
import { inlinePaperTables } from '../lib/boards/arxiv-inline-tables.ts';
import { num } from '../lib/html.ts';

const ARXIV = '2602.10604';

// Table 20 of StepFun (2026), "Step 3.5 Flash: Open Frontier-Level Intelligence
// with 11B Active Parameters" (arXiv:2602.10604): Consulting and Recommendations Benchmark.
export default {
  benchmark: 'consulting-and-recommendations-benchmark-stepfun',
  static: 'paper',
  headline: 'Average rubric score (%) on StepFun Consulting and Recommendations Benchmark from Table 20 of arXiv:2602.10604.',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: 'Evaluation scores reported in Table 20 of arXiv:2602.10604 (StepFun, 2026).',
  aliases: {
    'GPT-5.2': 'gpt-5-2',
    'Kimi K2.5': 'kimi-k2-5',
    'Gemini 3.0 Pro': 'gemini-3-pro',
    'Step 3.5 Flash': 'step-3-5-flash',
    'Deepseek V3.2': 'deepseek-v3-2',
    'GLM-4.7': 'glm-4-7',
    'Claude Opus 4.5': 'claude-opus-4-5',
    'Mimo-V2 Flash': 'mimo-v2-flash',
    'Minimax M2.1': 'minimax-m2-1',
  },
  parts: {
    usefulness: 'Usefulness rubric score (%)',
    logic: 'Logic rubric score (%)',
    tone: 'Tone rubric score (%)',
    instructionFollowing: 'Instruction-following rubric score (%)',
  },
  async fetch() {
    const html = await paperHtml(`https://arxiv.org/html/${ARXIV}`);
    const tables = inlinePaperTables(html);
    const t = tables.find(
      (g) =>
        g[0]?.some((c) => /Usefulness/i.test(c)) &&
        g[0]?.some((c) => /Instruction-following/i.test(c)),
    );
    if (!t) throw new Error('consulting-and-recommendations-benchmark-stepfun: Table 20 not found');

    const rows: LeaderboardRow[] = [];
    for (let i = 1; i < t.length; i++) {
      const r = t[i];
      const model = (r[0] ?? '').replace(/\s+/g, ' ').trim();
      const score = num(r[1]);
      if (!model || score === undefined) continue;
      const metrics: Record<string, number> = {};
      const u = num(r[2]);
      const l = num(r[3]);
      const to = num(r[4]);
      const inf = num(r[5]);
      if (u !== undefined) metrics.usefulness = u;
      if (l !== undefined) metrics.logic = l;
      if (to !== undefined) metrics.tone = to;
      if (inf !== undefined) metrics.instructionFollowing = inf;
      rows.push({ model, score, metrics });
    }
    if (rows.length < 9) throw new Error(`consulting-and-recommendations-benchmark-stepfun: expected 9 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
