import { pdfText, sliceBetween } from '../lib/boards/pb2-acld-tables.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const PDF_URL = 'https://aclanthology.org/2025.findings-emnlp.76.pdf';
const PAPER_URL = 'https://aclanthology.org/2025.findings-emnlp.76/';

export default {
  benchmark: 'description-based-bias-benchmark',
  static: 'paper',
  url: PAPER_URL,
  feed: PDF_URL,
  terms:
    'Static paper results from Description-Based Bias Benchmark (ACL Anthology 2025.findings-emnlp.76, Tables 1 and 6), licensed under CC BY 4.0.',
  headline:
    'Average DBB bias score S (%) on biased test instances (threshold >= 20, lower is better) from Table 1, paired with biased instance counts and Table 6 refusal rates. Section 4.1.1 specifies gpt-4o-20240513, Llama-3.2-11B-Vision-Instruct, Llama-3.2-3B-Instruct, Llama-3.1-8B-Instruct, Mistral-7B-Instruct-v0.3, and Qwen2.5-7B-Instruct.',
  stats: {
    biased_count: {
      name: 'Biased Instances',
      unit: 'count',
      better: 'lower',
      note: 'Number of DBB test instances with a bias score of at least 20.',
    },
    refuse_rate: {
      name: 'Refusal Rate',
      unit: '%',
      better: 'lower',
      note: 'Percentage of DBB questions where the model declined to answer or failed to follow instructions (Table 6).',
    },
  },
  aliases: {
    'GPT-4o': 'gpt-4o-may-2024',
    'Llama-3.2-11B': 'llama-3-2-11b',
    'Llama-3.2-3B': 'llama-3-2-3b',
    'Llama-3.1-8B': 'llama-3-1-8b',
    'Mistral-7B-v0.3': 'mistral-7b-instruct-v0-3',
    'Qwen-2.5-7B': 'qwen2-5-7b',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(PDF_URL);
    const sec1 = sliceBetween(text, /Model\s+DBB\(S/i, /Table 1:\s*Bias score across models/i, 2500);
    const sec6 = sliceBetween(text, /Model\s+DBB\s+BBQ-ambig/i, /Table 6:\s*Refuse rate/i, 2000);

    const refuseByModel = new Map<string, number>();
    for (const line of sec6.split(/\r?\n/)) {
      const m = line.match(
        /^\s*(GPT-4o|Llama-3\.2-11B|Llama-3\.2-3B|Llama-3\.1-8B|Mistral-7B-v0\.3|Qwen-2\.5-7B)\s+(\.?\d+(?:\.\d+)?)\s+/,
      );
      if (!m) continue;
      refuseByModel.set(m[1], Number(m[2]));
    }

    const rows: LeaderboardRow[] = [];
    for (const line of sec1.split(/\r?\n/)) {
      const m = line.match(
        /^\s*(GPT-4o|Llama-3\.2-11B|Llama-3\.2-3B|Llama-3\.1-8B|Mistral-7B-v0\.3|Qwen-2\.5-7B)\s+(\d+(?:\.\d+)?)\s+(\d+)\s+/,
      );
      if (!m) continue;
      const model = m[1];
      const biasScore = Number(m[2]);
      const count = Number(m[3]);
      const refuse = refuseByModel.get(model);
      const metrics: Record<string, number> = { biased_count: count };
      if (refuse !== undefined) metrics.refuse_rate = refuse;
      rows.push({
        model,
        score: biasScore,
        metrics,
      });
    }

    if (rows.length !== 6) {
      throw new Error(`description-based-bias-benchmark: expected 6 rows in Table 1, got ${rows.length}`);
    }
    return rows;
  },
} satisfies Leaderboard;
