import { parsePdfRows, pdfText, round, sliceBetween } from '../lib/boards/pb2-acle-tables.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const PDF_URL = 'https://aclanthology.org/2025.findings-emnlp.318.pdf';
const PAPER_URL = 'https://arxiv.org/abs/2503.02589';

export default {
  benchmark: 'mcitebench',
  static: 'paper',
  url: PAPER_URL,
  feed: PDF_URL,
  terms: 'Static paper results from MCiteBench (EMNLP 2025 Findings, Table 2), licensed under CC BY 4.0.',
  parts: {
    exp_single_cf1: { name: 'Explanation Single Citation F1', group: 'Explanation Single', unit: '%', better: 'higher' },
    exp_single_sf1: { name: 'Explanation Single Source F1', group: 'Explanation Single', unit: '%', better: 'higher' },
    exp_single_acc: { name: 'Explanation Single Accuracy', group: 'Explanation Single', unit: '%', better: 'higher' },
    exp_multi_cf1: { name: 'Explanation Multi Citation F1', group: 'Explanation Multi', unit: '%', better: 'higher' },
    exp_multi_sf1: { name: 'Explanation Multi Source F1', group: 'Explanation Multi', unit: '%', better: 'higher' },
    exp_multi_acc: { name: 'Explanation Multi Accuracy', group: 'Explanation Multi', unit: '%', better: 'higher' },
    loc_single_cf1: { name: 'Locating Single Citation F1', group: 'Locating Single', unit: '%', better: 'higher' },
    loc_single_sf1: { name: 'Locating Single Source F1', group: 'Locating Single', unit: '%', better: 'higher' },
    loc_single_acc: { name: 'Locating Single Accuracy', group: 'Locating Single', unit: '%', better: 'higher' },
  },
  headline:
    'Mean Citation F1 (%) across Explanation Single-Source, Explanation Multi-Source, and Locating Single-Source tasks in Table 2 of the MCiteBench paper (EMNLP 2025 Findings). Higher is better. GPT-4o maps to gpt-4o-2024-11-20 and GPT-4o-mini maps to gpt-4o-mini-2024-07-18 per Section 5.1.',
  aliases: {
    'GPT-4o (2024-11-20)': 'gpt-4o-nov-2024',
    'GPT-4o-mini (2024-07-18)': 'gpt-4o-mini',
    'MiniCPM-V-2.6': 'minicpm-v-2-6',
    'Qwen2-VL-7B': 'qwen2-vl-7b-instruct',
    'Qwen2-VL-72B': 'qwen2-vl-72b-instruct',
    'InternVL2.5-8B': 'internvl2-5-8b',
    'InternVL2.5-78B': 'internvl2-5-78b',
    'Llama-3.2-Vision-11B': 'llama-3-2-11b',
    'Llama-3.2-Vision-90B': 'llama-3-2-90b',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(PDF_URL);
    const sec = sliceBetween(text, /Explanation\s+Locating/i, /Table 2:/i, 5000);
    const parsed = parsePdfRows(sec, { minNums: 12, maxNums: 12 });
    const rows = parsed.map((r) => {
      const [esCf1, esSf1, , esAcc, emCf1, emSf1, , emAcc, lsCf1, lsSf1, , lsAcc] = r.nums;
      let model = r.label;
      if (/^GPT-4o$/i.test(model)) model = 'GPT-4o (2024-11-20)';
      else if (/^GPT-4o-mini$/i.test(model)) model = 'GPT-4o-mini (2024-07-18)';
      return {
        model,
        score: round((esCf1 + emCf1 + lsCf1) / 3, 2),
        metrics: {
          exp_single_cf1: esCf1,
          exp_single_sf1: esSf1,
          exp_single_acc: esAcc,
          exp_multi_cf1: emCf1,
          exp_multi_sf1: emSf1,
          exp_multi_acc: emAcc,
          loc_single_cf1: lsCf1,
          loc_single_sf1: lsSf1,
          loc_single_acc: lsAcc,
        },
      };
    });
    if (rows.length < 10) throw new Error(`mcitebench: expected >=10 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
