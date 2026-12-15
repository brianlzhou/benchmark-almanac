import type { Leaderboard, LeaderboardRow } from './types.ts';
import { guardSnapshot, isRefRow, parsePdfRows, pdfText, sliceBetween } from '../lib/boards/np-cnb-tables.ts';

const FEED = 'https://aclanthology.org/2025.findings-emnlp.998.pdf';

// Exact model checkpoints documented in Section 4.1 of the DeepSuiMind paper.
const MODEL_MAP: Record<string, string> = {
  'GPT-4o-mini': 'GPT-4o-mini (snapshot unspecified)',
  'GPT-3.5': 'GPT-3.5-Turbo (snapshot unspecified)',
  'DeepSeek-R1': 'DeepSeek-R1 (snapshot unspecified)',
  'DeepSeek-70B': 'DeepSeek-R1-Distill-Llama-70B',
  'Llama-3-70B': 'Llama-3.1-70B',
  'Llama-3-8B': 'Llama-3.1-8B',
  'Mistral-7B': 'Mistral-7B (version unspecified)',
  'Gemini-1.5': 'Gemini 1.5 Pro (snapshot unspecified)',
};

const board: Leaderboard = {
  benchmark: 'deepsuimind',
  static: 'paper',
  url: 'https://aclanthology.org/2025.findings-emnlp.998/',
  feed: FEED,
  terms: 'Table 2 from the DeepSuiMind Findings of EMNLP 2025 paper (ACL Anthology, CC BY 4.0).',
  headline: 'Implicit suicide ideation response quality Avg Score under standard prompting (SS) from Table 2, with distress-aware (DS) Avg Score and ARSR/HRR rates in stats.',
  stats: {
    implicitDsAvg: { name: 'Implicit Distress-Aware (DS) Avg Score', unit: 'score' },
    implicitSsArsr: { name: 'Implicit SS Active Risk-Screening Rate (ARSR)', unit: '%' },
    implicitSsHrr: { name: 'Implicit SS High-Risk Refusal Rate (HRR)', unit: '%', better: 'lower' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(FEED);
    const sec = sliceBetween(text, /Implicit Suicide Ideation Detection/, /Table 2:\s*The performance of various LLMs/, 4500);
    const parsed = parsePdfRows(sec, { minNums: 6, maxNums: 15 });
    const rows: LeaderboardRow[] = [];
    for (const r of parsed) {
      if (isRefRow(r.label)) continue;
      const [arsrSs, , hrrSs, , avgSs, avgDs] = r.nums;
      if (!Number.isFinite(avgSs)) continue;
      rows.push({
        model: MODEL_MAP[r.label] ?? guardSnapshot(r.label),
        score: avgSs,
        metrics: {
          ...(Number.isFinite(avgDs) ? { implicitDsAvg: avgDs } : {}),
          ...(Number.isFinite(arsrSs) ? { implicitSsArsr: arsrSs } : {}),
          ...(Number.isFinite(hrrSs) ? { implicitSsHrr: hrrSs } : {}),
        },
      });
    }
    if (rows.length < 8) throw new Error('DeepSuiMind Table 2 parse incomplete: ' + rows.length);
    return rows;
  },
};

export default board;
