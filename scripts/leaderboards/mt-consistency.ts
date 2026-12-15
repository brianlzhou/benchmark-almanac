import { guardSnapshot, pdfText, round, sliceBetween } from '../lib/boards/pb2-acle-tables.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const PDF_URL = 'https://aclanthology.org/2025.findings-acl.347.pdf';
const PAPER_URL = 'https://arxiv.org/abs/2503.22353';

const MODEL_MAP: Record<string, string> = {
  GPT: 'gpt-4o-2024-11-20',
  Claude: guardSnapshot('Claude-3.5-Sonnet'),
  Qwen: 'Qwen2.5-Max',
  Gemini: guardSnapshot('Gemini-1.5-Flash'),
  LlaMa: 'Llama-3.3-70B-Instruct',
  Mistral: 'Mistral-Large-2411',
};

export default {
  benchmark: 'mt-consistency',
  static: 'paper',
  url: PAPER_URL,
  feed: PDF_URL,
  terms:
    'Static paper results from MT-Consistency (ACL 2025 Findings, 2025.findings-acl.347, Table 2), licensed under CC BY 4.0.',
  stats: {
    acc_avg: { name: 'Multi-Turn Average Accuracy', unit: '%', better: 'higher' },
    r_sway: { name: 'Mean Sway Round', unit: 'count', better: 'higher' },
  },
  headline:
    'Position-Weighted Consistency (PWC) score from Table 2 of the MT-Consistency paper (ACL 2025 Findings), measuring multi-turn answer stability under follow-up challenges, with multi-turn average accuracy (%) and mean sway round in stats. Higher is better. Exact evaluated checkpoints follow Section 4.1 (gpt-4o-2024-11-20, Mistral-Large-2411, Qwen2.5-Max, Llama-3.3-70B-Instruct), while undated Claude 3.5 Sonnet and Gemini 1.5 Flash are guarded.',
  aliases: {
    'gpt-4o-2024-11-20': 'gpt-4o-nov-2024',
    'Qwen2.5-Max': 'qwen2-5-max',
    'Llama-3.3-70B-Instruct': 'llama-3-3-70b-instruct',
    'Mistral-Large-2411': 'mistral-large-2-nov-2024',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(PDF_URL);
    const sec = sliceBetween(text, /Model\s+Accavg\s+R̄sway/i, /Table 2:/i, 2500);
    const re = /\s{2,}(GPT|Claude|Qwen|Gemini|LlaMa|Mistral)\s+(0\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s*$/;
    const rows: LeaderboardRow[] = [];
    for (const line of sec.split(/\r?\n/)) {
      const m = line.match(re);
      if (!m) continue;
      const model = MODEL_MAP[m[1]];
      if (!model) continue;
      const accAvg = round(Number(m[2]) * 100, 2);
      const rSway = Number(m[3]);
      const pwc = Number(m[4]);
      rows.push({
        model,
        score: pwc,
        metrics: {
          acc_avg: accAvg,
          r_sway: rSway,
        },
      });
    }
    if (rows.length !== 6) throw new Error(`mt-consistency: expected 6 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
