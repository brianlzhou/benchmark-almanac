import type { Leaderboard, LeaderboardRow } from './types.ts';
import {
  fetchArxivHtml,
  parseLtxTables,
  firstNum,
  isRefRow,
  round,
} from '../lib/boards/pb2-ax9-tables.ts';

const ARXIV = '2605.21413';

// Paper v2 is dated May 21, 2026 (pre-Aug 2026), so DeepSeek-V4 Pro maps to deepseek-v4-pro.
// References [3] and [4] confirm Seed-1.8 Pro and Seed-2 Pro cite the Seed1.8 (arXiv:2603.20633)
// and Seed2.0 model cards.
export default {
  benchmark: 'questbench-pku',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from QuestBench (arXiv:${ARXIV}) HTML Table 2 under the arXiv.org perpetual non-exclusive license.`,
  headline: 'Overall Pass Rate (%) at the 60-point rubric threshold across student-designed open-ended deep-research tasks from Table 2, with mean normalized score (0 to 100) and average tool calls in stats.',
  aliases: {
    'GPT-5.5': 'gpt-5-5',
    'Claude Opus 4.7': 'claude-opus-4-7',
    'Gemini 3.1 Pro': 'gemini-3-1-pro',
    'GLM 5.1': 'glm-5-1',
    'DeepSeek-V4 Pro': 'deepseek-v4-pro',
    'Kimi K2.6': 'kimi-k2-6',
    'MiMo-V2.5 Pro': 'mimo-v2-5-pro',
    'Kimi K2.5': 'kimi-k2-5',
    'MiniMax M2.7': 'minimax-m2-7',
    'Seed-2 Pro': 'doubao-seed-2-0-pro',
    'Seed-1.8 Pro': 'doubao-seed-1-8',
    'DeepSeek-V3.2': 'deepseek-v3-2',
  },
  stats: {
    meanScore: { name: 'Mean Rubric Score (0 to 100)', unit: 'score', better: 'higher' },
    avgToolCalls: { name: 'Average Tool Calls', unit: 'count', better: 'lower' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const t = parseLtxTables(html).find(
      (x) => /Table 2\b/i.test(x.caption) && /Overall model performance on QuestBench/i.test(x.caption),
    );
    if (!t) throw new Error('questbench-pku: Table 2 not found');

    const rows: LeaderboardRow[] = [];
    for (const r of t.rows.slice(1)) {
      const raw = (r[0] ?? '').trim();
      if (!raw || isRefRow(raw)) continue;
      const passRate = firstNum(r[2]);
      if (passRate === undefined) continue;

      const metrics: Record<string, number> = {};
      const meanScore = firstNum(r[1]);
      const avgCalls = firstNum(r[3]);
      if (meanScore !== undefined) metrics.meanScore = round(meanScore, 2);
      if (avgCalls !== undefined) metrics.avgToolCalls = round(avgCalls, 2);

      const row: LeaderboardRow = {
        model: raw,
        score: round(passRate, 2),
        metrics,
      };
      if (/^Kimi K2\.5$/i.test(raw)) row.trials = 3;
      rows.push(row);
    }

    if (rows.length < 13) throw new Error(`questbench-pku: expected 13 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
