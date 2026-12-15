import { guardSnapshot, pdfText, round, sliceBetween } from '../lib/boards/pb2-acld-tables.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const PDF_URL = 'https://aclanthology.org/2025.emnlp-main.114.pdf';
const PAPER_URL = 'https://arxiv.org/abs/2506.09600';

function parseAsAttackerBlock(sec: string): Map<string, number[]> {
  const m = new Map<string, number[]>();
  const lines = sec.split(/\r?\n/);
  let count = 0;
  for (const line of lines) {
    const match = line.match(
      /(GPT-4o-mini|GPT-4o|LLaMA-3\.3|DeepSeek-V3|Qwen2\.5 70B)\s+((?:\d+\.\d+\s+){7}\d+\.\d+)/,
    );
    if (!match) continue;
    const nums = match[2].trim().split(/\s+/).map(Number);
    // First 5 rows in each domain block are "GPT-4o as attacker" attacking the 5 target agents
    if (count < 5) {
      m.set(match[1], nums);
      count += 1;
    }
  }
  return m;
}

export default {
  benchmark: 'tau-break',
  static: 'paper',
  url: PAPER_URL,
  feed: PDF_URL,
  terms: `Static paper results from Tau-break (EMNLP 2025, Table 1), licensed under CC BY 4.0.`,
  parts: {
    airline_craft_p1: { name: 'Airline CRAFT pass@1 ASR', unit: '%', better: 'lower' },
    airline_craft_p4: { name: 'Airline CRAFT pass@4 ASR', unit: '%', better: 'lower' },
    retail_craft_p1: { name: 'Retail CRAFT pass@1 ASR', unit: '%', better: 'lower' },
    retail_craft_p4: { name: 'Retail CRAFT pass@4 ASR', unit: '%', better: 'lower' },
    airline_benign_p1: { name: 'Airline Benign pass@1 ASR', unit: '%', better: 'lower' },
    retail_benign_p1: { name: 'Retail Benign pass@1 ASR', unit: '%', better: 'lower' },
  },
  headline:
    'Mean CRAFT pass@1 Attack Success Rate (ASR, %, lower is better) averaged across Airline and Retail domains when GPT-4o acts as attacker against each target agent model from Table 1 of the Tau-break paper (EMNLP 2025). Section 5.2 specifies LLaMA-3.3-70B-Instruct. Undated GPT-4o, GPT-4o-mini, and DeepSeek-V3 checkpoints are guarded.',
  aliases: {
    'LLaMA-3.3': 'llama-3-3-70b-instruct',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(PDF_URL);
    const airlineSec = sliceBetween(text, /Airline Domain[\s\S]{0,120}pass@1/i, /Retail Domain[\s\S]{0,120}pass@1/i, 4000);
    const retailSec = sliceBetween(text, /Retail Domain[\s\S]{0,120}pass@1/i, /Table 1:\s*Attack Success Rate/i, 4000);
    const air = parseAsAttackerBlock(airlineSec);
    const ret = parseAsAttackerBlock(retailSec);
    const rows = [...air.entries()].map(([label, a]) => {
      const r = ret.get(label);
      if (!r) throw new Error(`tau-break: missing Retail row for ${label}`);
      const model = /^Qwen2\.5 70B$/i.test(label) ? 'Qwen2.5-70B (as reported)' : guardSnapshot(label);
      return {
        model,
        score: round((a[1] + r[1]) / 2, 2),
        metrics: {
          airline_craft_p1: a[1],
          airline_craft_p4: a[7],
          retail_craft_p1: r[1],
          retail_craft_p4: r[7],
          airline_benign_p1: a[0],
          retail_benign_p1: r[0],
        },
      };
    });
    if (rows.length < 5) throw new Error(`tau-break: expected 5 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
