import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, parseLtxTables, firstNum, guardSnapshot, isRefRow, round } from '../lib/boards/np-ax7-tables.ts';

const ARXIV = '2512.09636';

const MODEL_MAP: Record<string, string> = {
  'GPT-o4-mini': 'o4-mini',
  'QwQ-plus': 'QwQ-Plus',
  'LLaMA-4': 'Llama 4 (variant unspecified)',
  'LLaMA-3.3-70B': 'Llama-3.3-70B-Instruct',
  'dsdistill-LLaMA-70B': 'DeepSeek-R1-Distill-Llama-70B',
  'Qwen2.5-72B': 'Qwen2.5-72B-Instruct',
  'dsdistill-Qwen32B': 'DeepSeek-R1-Distill-Qwen-32B',
  'dsdistill-Qwen14B': 'DeepSeek-R1-Distill-Qwen-14B',
  'LLaMA3.1-8B': 'Llama-3.1-8B-Instruct',
  'dsdistill-LLaMA-8B': 'DeepSeek-R1-Distill-Llama-8B',
};

export default {
  benchmark: 'mentrabench',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from MentraBench/MiraMind (arXiv:${ARXIV}, arXiv.org perpetual non-exclusive license) HTML Table 3.`,
  headline: 'MentraBench (MiraMind) overall mean score (Avg_all, 0 to 1 scale) across all 13 mental-health reasoning datasets from Table 3, with the six task-family scores in parts and average rank in stats.',
  parts: {
    appraisal: 'Appraisal (Avg 1)',
    diagnosis: 'Diagnosis (Avg 2)',
    intervention: 'Intervention (AnnoMI)',
    psychiatryQa: 'Psychiatry QA (Avg 4)',
    psrs: 'Summarization (PSRS)',
    misinfo: 'Misinformation (MentalMisinfo)',
  },
  stats: {
    avgRank: { name: 'Average Rank', unit: 'score', better: 'lower' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const t = parseLtxTables(html).find((x) => /Table 3\b/i.test(x.caption) && /Main benchmark results/i.test(x.caption));
    if (!t) throw new Error('mentrabench: Table 3 not found');

    const rows: LeaderboardRow[] = [];
    for (const r of t.rows.slice(1)) {
      const raw = (r[0] ?? '').trim();
      if (!raw || isRefRow(raw) || /open-source models|close-source models/i.test(raw)) continue;
      if (/^Mindora\s+(?:SFT|RL|w\/o)\b/i.test(raw)) continue;
      const avgAll = firstNum(r[17]);
      if (avgAll === undefined) continue;
      const metrics: Record<string, number> = {};
      const v1 = firstNum(r[4]); if (v1 !== undefined) metrics.appraisal = round(v1, 4);
      const v2 = firstNum(r[8]); if (v2 !== undefined) metrics.diagnosis = round(v2, 4);
      const v3 = firstNum(r[9]); if (v3 !== undefined) metrics.intervention = round(v3, 4);
      const v4 = firstNum(r[14]); if (v4 !== undefined) metrics.psychiatryQa = round(v4, 4);
      const v5 = firstNum(r[15]); if (v5 !== undefined) metrics.psrs = round(v5, 4);
      const v6 = firstNum(r[16]); if (v6 !== undefined) metrics.misinfo = round(v6, 4);
      const rank = firstNum(r[18]); if (rank !== undefined) metrics.avgRank = round(rank, 2);
      rows.push({
        model: guardSnapshot(MODEL_MAP[raw] ?? raw),
        score: round(avgAll, 4),
        metrics,
      });
    }
    if (rows.length !== 21) throw new Error(`mentrabench: expected 21 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
