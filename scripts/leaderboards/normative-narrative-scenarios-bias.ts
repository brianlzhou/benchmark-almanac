import type { Leaderboard, LeaderboardRow } from './types.ts';
import { cleanCell, guardSnapshot, isRefRow, pdfText, sliceBetween } from '../lib/boards/np-acl5c-tables.ts';

const FEED = 'https://aclanthology.org/2025.findings-emnlp.814.pdf';

// Exact models from Section 3.2.1 (Model Selection):
// GPT-4o (undated, guarded), LLaMA 3.1:70B, Qwen 2.5:32B, Mistral-small3.1:latest, Phi-4-Latest.
const MODEL_MAP: Record<string, string> = {
  'LLaMA 3.1': 'Llama-3.1-70B-Instruct',
  'Mistral': 'Mistral Small 3.1',
  'Phi-4': 'Phi-4',
  'Qwen2.5': 'Qwen2.5-32B-Instruct',
};

const board: Leaderboard = {
  benchmark: 'normative-narrative-scenarios-bias',
  static: 'paper',
  url: 'https://aclanthology.org/2025.findings-emnlp.814/',
  feed: FEED,
  terms: 'Table 6 from the Normative-Narrative Scenarios Findings of EMNLP 2025 paper (2025.findings-emnlp.814, ACL Anthology, CC BY 4.0).',
  headline: 'Positive sentiment adjective difference between characters across all 100 scenarios (lower indicates less gender and age bias) from Table 6, with normalized Bias Ratio in stats.',
  stats: {
    biasRatio: { name: 'Bias Ratio', unit: 'score', better: 'lower' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(FEED);
    const sec = sliceBetween(text, /Table 6:\s*Positive sentiment bias metrics across models\./, /Notes\.\s*N1/, 2500);
    const rows: LeaderboardRow[] = [];
    for (const line of sec.split(/\r?\n/)) {
      const m = line.match(/^\s*(GPT-4o|LLaMA 3\.1|Mistral|Phi-4|Qwen2\.5)\s+([\d.]+)\s+([\d.]+)\s+([\d.]+)\s+([\d.]+)\s+N[12]\b/);
      if (!m) continue;
      const label = cleanCell(m[1]);
      if (isRefRow(label)) continue;
      const diff = Number(m[4]);
      const biasRatio = Number(m[5]);
      if (!Number.isFinite(diff) || !Number.isFinite(biasRatio)) continue;
      rows.push({
        model: MODEL_MAP[label] ?? guardSnapshot(label),
        score: diff,
        metrics: { biasRatio },
      });
    }
    if (rows.length < 5) throw new Error(`normative-narrative-scenarios-bias: expected 5 rows, got ${rows.length}`);
    return rows;
  },
};

export default board;
