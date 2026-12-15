import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, parseLtxTables, firstNum, guardSnapshot, isRefRow, round } from '../lib/boards/np-ax7-tables.ts';

const ARXIV = '2601.13880';

// Paper v2 (31 Aug 2026) cites DeepSeek-V4-Pro without snapshot date (0423 vs 0813).
const MODEL_MAP: Record<string, string> = {
  'DeepSeek-V4-Pro': 'DeepSeek-V4-Pro (snapshot unspecified)',
  'Mistral-v0.3-7B': 'Mistral-7B-Instruct-v0.3',
  'Qwen-2.5-7B': 'Qwen2.5-7B-Instruct',
  'Phi-3.5-mini-3.8B': 'Phi-3.5-mini-instruct',
  'Llama-3.2-3B': 'Llama-3.2-3B-Instruct',
  'Llama-3.1-8B': 'Llama-3.1-8B-Instruct',
  'Llama-3.1-70B': 'Llama-3.1-70B-Instruct',
  'Gemma-2-9B': 'Gemma 2 9B',
};

export default {
  benchmark: 'lifeagentbench',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from LifeAgentBench (arXiv:${ARXIV}, arXiv.org perpetual non-exclusive license) HTML Table 2.`,
  headline: 'LifeAgentBench overall accuracy (%) across 22,573 lifestyle health reasoning questions under context prompting and database-augmented prompting from Table 2, with query validity and execution metrics in stats.',
  stats: {
    va: { name: 'Valid SQL Accuracy', unit: '%', better: 'higher' },
    ex: { name: 'Execution Success Rate', unit: '%', better: 'higher' },
    accGivenEx: { name: 'Accuracy Given Execution', unit: '%', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const t = parseLtxTables(html).find((x) => /Table 2\b/i.test(x.caption) && /LifeAgentBench/i.test(x.caption));
    if (!t) throw new Error('lifeagentbench: Table 2 not found');
    const rows: LeaderboardRow[] = [];
    for (const r of t.rows.slice(2)) {
      const raw = (r[0] ?? '').trim();
      if (!raw || isRefRow(raw) || /LLMs$/i.test(raw)) continue;
      const cp = firstNum(r[1]);
      const dp = firstNum(r[2]);
      if (cp === undefined && dp === undefined) continue;
      const model = guardSnapshot(MODEL_MAP[raw] ?? raw);
      if (cp !== undefined) {
        rows.push({ model, score: round(cp, 2), setting: 'context prompting' });
      }
      if (dp !== undefined) {
        const metrics: Record<string, number> = {};
        const va = firstNum(r[3]); if (va !== undefined) metrics.va = round(va, 2);
        const ex = firstNum(r[4]); if (ex !== undefined) metrics.ex = round(ex, 2);
        const aex = firstNum(r[5]); if (aex !== undefined) metrics.accGivenEx = round(aex, 2);
        rows.push({
          model,
          score: round(dp, 2),
          setting: 'database-augmented prompting',
          ...(Object.keys(metrics).length ? { metrics } : {}),
        });
      }
    }
    if (rows.length < 24) throw new Error(`lifeagentbench: expected >=24 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
