import { pdfText, round, sliceBetween } from '../lib/boards/pb2-aclf-tables.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const PDF_URL = 'https://aclanthology.org/2024.emnlp-main.404.pdf';
const PAPER_URL = 'https://arxiv.org/abs/2406.12546';

const MODEL_MAP: Record<string, string> = {
  'LLaMA-2-7b': 'Llama-2-7b-chat-hf',
  'LLaMA-2-13b': 'Llama-2-13b-chat-hf',
  'LLaMA-2-70b': 'Llama-2-70b-chat-hf',
  'LLaMA-3-8B': 'Meta-Llama-3-8B-Instruct',
  'LLaMA-3-70B': 'Meta-Llama-3-70B-Instruct',
  'Mixtral-8x7B': 'Mixtral-8x7B-Instruct-v0.1',
};

const SETTING_MAP: Record<string, string> = {
  'zero shot': 'Zero-shot',
  'four shot': '4-shot',
  'eight shot': '8-shot',
  'zero CoT': 'Zero-shot CoT',
  'four CoT': '4-shot CoT',
  'eight CoT': '8-shot CoT',
};

export default {
  benchmark: 'truthquest',
  static: 'paper',
  url: PAPER_URL,
  feed: PDF_URL,
  terms: 'Static paper results from TruthQuest (EMNLP 2024, Table 7 extending Table 2), licensed under CC BY 4.0.',
  parts: {
    setS: { name: 'Set S (Simple)', group: 'Statement Set', unit: '%', better: 'higher' },
    setI: { name: 'Set I (Intermediate)', group: 'Statement Set', unit: '%', better: 'higher' },
    setE: { name: 'Set E (Extended)', group: 'Statement Set', unit: '%', better: 'higher' },
    chars3: { name: '3 Characters', group: 'Puzzle Size', unit: '%', better: 'higher' },
    chars4: { name: '4 Characters', group: 'Puzzle Size', unit: '%', better: 'higher' },
    chars5: { name: '5 Characters', group: 'Puzzle Size', unit: '%', better: 'higher' },
    chars6: { name: '6 Characters', group: 'Puzzle Size', unit: '%', better: 'higher' },
  },
  headline:
    'Mean exact-match accuracy (%) averaged across all 12 TruthQuest subsets (Sets S, I, and E across 3 to 6 characters) from Table 7 (extending Table 2) of the TruthQuest paper (EMNLP 2024), scaled from 0 to 1 fractions to percentages and excluding the Random Baseline row. Model checkpoints match Section 4 and Table 3. Higher is better.',
  aliases: {
    'Llama-2-7b-chat-hf': 'llama-2-chat-7b',
    'Llama-2-13b-chat-hf': 'llama-2-chat-13b',
    'Llama-2-70b-chat-hf': 'llama-2-chat-70b',
    'Meta-Llama-3-8B-Instruct': 'llama-3-8b',
    'Meta-Llama-3-70B-Instruct': 'llama-3-70b',
    'Mixtral-8x7B-Instruct-v0.1': 'mixtral-8x7b-instruct-v0-1',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(PDF_URL);
    const capIdx = text.search(/Table 7:\s*Additional accuracy values of LLaMA-3-8B/i);
    if (capIdx < 0) throw new Error('truthquest: Table 7 caption not found');
    const sec = sliceBetween(text.slice(Math.max(0, capIdx - 3200), capIdx), /Set S\s+Set I\s+Set E/i);

    const parsed: { prefix: string; nums: number[] }[] = [];
    for (const line of sec.split(/\r?\n/)) {
      const m = line.match(/^\s*(.*?)\s+((?:0\.\d{2})(?:\s+0\.\d{2}){11})\s*$/);
      if (!m) continue;
      const prefix = m[1].trim();
      if (/^Random Baseline/i.test(prefix)) continue;
      parsed.push({ prefix, nums: m[2].trim().split(/\s+/).map(Number) });
    }

    // Table 7 has 16 model rows: 6 zero-shot rows, 5 additional prompting modes for LLaMA-3-8B, 5 for LLaMA-3-70B.
    if (parsed.length !== 16) throw new Error(`truthquest: expected 16 rows in Table 7, got ${parsed.length}`);

    const pct = (v: number) => round(v * 100, 2);
    const avg = (xs: number[]) => pct(xs.reduce((a, b) => a + b, 0) / xs.length);

    return parsed.map((row, idx) => {
      let modelKey = '';
      let settingKey = '';
      if (idx < 6) {
        modelKey = row.prefix;
        settingKey = 'zero shot';
      } else if (idx < 11) {
        modelKey = 'LLaMA-3-8B';
        settingKey = row.prefix.replace(/^LLaMA-3-8B\s+/, '').trim();
      } else {
        modelKey = 'LLaMA-3-70B';
        settingKey = row.prefix.replace(/^LLaMA-3-70B\s+/, '').trim();
      }
      const model = MODEL_MAP[modelKey];
      const setting = SETTING_MAP[settingKey];
      if (!model || !setting) {
        throw new Error(`truthquest: unmapped row (${modelKey}, ${settingKey})`);
      }
      const n = row.nums;
      return {
        model,
        setting,
        score: avg(n),
        metrics: {
          setS: avg(n.slice(0, 4)),
          setI: avg(n.slice(4, 8)),
          setE: avg(n.slice(8, 12)),
          chars3: avg([n[0], n[4], n[8]]),
          chars4: avg([n[1], n[5], n[9]]),
          chars5: avg([n[2], n[6], n[10]]),
          chars6: avg([n[3], n[7], n[11]]),
        },
      };
    });
  },
} satisfies Leaderboard;
