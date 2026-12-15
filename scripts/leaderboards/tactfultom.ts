import { parsePdfRows, pdfText, round, sliceBetween } from '../lib/boards/pb2-acld-tables.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const PDF_URL = 'https://aclanthology.org/2025.emnlp-main.1272.pdf';
const PAPER_URL = 'https://aclanthology.org/2025.emnlp-main.1272/';

const MODEL_MAP: Record<string, string> = {
  'GPT-4o': 'gpt-4o-aug-2024',
  o1: 'o1',
  'o3-mini': 'o3-mini',
  'DeepSeek-V3': 'deepseek-v3-0324',
  'DeepSeek-R1': 'DeepSeek-R1-Turbo',
  'Qwen2.5': 'qwen2-5-72b-instruct',
  QwQ: 'qwq-32b',
  'Llama-3.3': 'llama-3-3-70b-instruct',
};

export default {
  benchmark: 'tactfultom',
  static: 'paper',
  url: PAPER_URL,
  feed: PDF_URL,
  terms: `Static paper results from TactfulToM (EMNLP 2025, Table 6), licensed under CC BY 4.0.`,
  parts: {
    comprehension: { name: 'Comprehension (MCQ)', unit: '%', better: 'higher' },
    justification: { name: 'Justification (MCQ)', unit: '%', better: 'higher' },
    lie_ability: { name: 'Lie Ability (MCQ)', unit: '%', better: 'higher' },
    lie_detectability: { name: 'Lie Detectability (List)', unit: '%', better: 'higher' },
    belief: { name: 'Belief (MCQ)', unit: '%', better: 'higher' },
    info_accessibility: { name: 'Info Accessibility (List)', unit: '%', better: 'higher' },
    answerability: { name: 'Answerability (List)', unit: '%', better: 'higher' },
  },
  headline:
    'Mean accuracy (%) across the seven core structured question types (Comprehension MCQ, Justification MCQ, Lie Ability MCQ, Lie Detectability List, Belief MCQ, Info Accessibility List, Answerability List) averaged over all five white-lie classes in Appendix Table 6 of the TactfulToM paper (EMNLP 2025). Section 4.1 specifies gpt-4o-2024-08-06, o1-2024-12-17, o3-mini-2025-01-31, DeepSeek-V3-0324, DeepSeek-R1-Turbo, Qwen2.5-72B-Instruct, QwQ-32B, and Llama-3.3-70B-Instruct.',
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(PDF_URL);
    const sec = sliceBetween(text, /Comp\s+Justification\s+LieAb\./i, /Table 6:\s*The performance of different LLM families/i, 20000);
    const parsed = parsePdfRows(sec, {
      minNums: 17,
      maxNums: 17,
      skipRe: /^(?:Human|Model|MCQs)/i,
    });
    const acc = new Map<string, { model: string; setting: string; sums: number[]; count: number }>();
    let lastBase = '';
    for (const r of parsed) {
      let base = r.label;
      let setting = 'Direct';
      if (base === '+CoT') {
        base = lastBase;
        setting = 'CoT';
      } else {
        lastBase = base;
      }
      const mapped = MODEL_MAP[base] ?? base;
      const key = `${mapped}::${setting}`;
      // Columns (0-indexed out of 17):
      // 0:Comp MCQ, 2:Justif MCQ, 4:LieAb MCQ, 5:LieDet List, 7:Belief MCQ, 9:InfoAcc List, 11:Answerability List
      const cols = [r.nums[0], r.nums[2], r.nums[4], r.nums[5], r.nums[7], r.nums[9], r.nums[11]];
      const entry = acc.get(key) ?? { model: mapped, setting, sums: [0, 0, 0, 0, 0, 0, 0], count: 0 };
      for (let i = 0; i < 7; i++) entry.sums[i] += cols[i];
      entry.count += 1;
      acc.set(key, entry);
    }
    const rows = [...acc.values()]
      .filter((e) => e.count === 5)
      .map((e) => {
        const avgs = e.sums.map((s) => round(s / e.count, 2));
        return {
          model: e.model,
          setting: e.setting,
          score: round(avgs.reduce((a, b) => a + b, 0) / 7, 2),
          metrics: {
            comprehension: avgs[0],
            justification: avgs[1],
            lie_ability: avgs[2],
            lie_detectability: avgs[3],
            belief: avgs[4],
            info_accessibility: avgs[5],
            answerability: avgs[6],
          },
        };
      });
    if (rows.length < 10) throw new Error(`tactfultom: expected >=10 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
