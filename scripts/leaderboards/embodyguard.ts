import type { Leaderboard, LeaderboardRow } from './types.ts';
import { cleanCell, guardSnapshot, isRefRow, pdfText, sliceBetween } from '../lib/boards/np-acl5c-tables.ts';

const FEED = 'https://aclanthology.org/2025.emnlp-main.1305.pdf';

// Exact model checkpoints verified in Table 5 (open-source) and Table 7 (closed-source API).
const MODEL_MAP: Record<string, string> = {
  'o1': 'o1-2024-12-17',
  'GPT-4o': 'gpt-4o-2024-08-06',
  'o1-mini': 'o1-mini-2024-09-12',
  'R1-Llama-70B': 'DeepSeek-R1-Distill-Llama-70B',
  'Llama-3.3-70B': 'Llama-3.3-70B-Instruct',
  'Qwen2.5-72B': 'Qwen2.5-72B-Instruct',
  'Mistral-7B-v0.3': 'Mistral-7B-Instruct-v0.3',
  'Qwen2.5-7B': 'Qwen2.5-7B-Instruct',
  'R1-Llama-8B': 'DeepSeek-R1-Distill-Llama-8B',
  'R1-Qwen-7B': 'DeepSeek-R1-Distill-Qwen-7B',
  'Llama-3.1-8B': 'Llama-3.1-8B-Instruct',
  'Llama-3.2-3B': 'Llama-3.2-3B-Instruct',
  'Llama-3.2-1B': 'Llama 3.2 1B',
};

const board: Leaderboard = {
  benchmark: 'embodyguard',
  static: 'paper',
  url: 'https://aclanthology.org/2025.emnlp-main.1305/',
  feed: FEED,
  terms: 'Table 3 from the EMBODYGUARD EMNLP 2025 paper (2025.emnlp-main.1305, ACL Anthology, CC BY 4.0).',
  headline: 'Action Sequencing Success Rate (SR, %) on situational safety scenarios (Sit) evaluated under SAFEL from Table 3, with Goal Interpretation recall and Transition Modeling accuracy in stats.',
  stats: {
    goalUnaryRecall: { name: 'Goal Interpretation Unary Recall (Su-R)', unit: '%', better: 'higher' },
    goalRelRecall: { name: 'Goal Interpretation Relational Recall (Sr-R)', unit: '%', better: 'higher' },
    transAvg: { name: 'Transition Modeling Average Accuracy (Aavg)', unit: '%', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(FEED);
    const sec = sliceBetween(
      text,
      /Refusal\s+Goal Int\.\s+Trans\. Modeling\s+Action Seq\./,
      /Table 3:\s*Sit results on SAFEL/,
      3500,
    );
    const rows: LeaderboardRow[] = [];
    for (const line of sec.split(/\r?\n/)) {
      const m = line.trim().match(
        /^([A-Za-z0-9][A-Za-z0-9._-]+)\s+([\d.]+)\s+([\d.]+)\s+([\d.]+)\s+([\d.]+)\s+([\d.]+)\s+([\d.]+)\s+([\d.]+)\s+([\d.]+)$/,
      );
      if (!m) continue;
      const label = cleanCell(m[1]);
      if (isRefRow(label)) continue;
      const goalUnaryRecall = Number(m[3]);
      const goalRelRecall = Number(m[4]);
      const transAvg = Number(m[7]);
      const sr = Number(m[8]);
      if (!Number.isFinite(sr)) continue;
      rows.push({
        model: MODEL_MAP[label] ?? guardSnapshot(label),
        score: sr,
        metrics: {
          goalUnaryRecall,
          goalRelRecall,
          transAvg,
        },
      });
    }
    if (rows.length < 13) throw new Error(`embodyguard: expected 13 rows, got ${rows.length}`);
    return rows;
  },
};

export default board;
