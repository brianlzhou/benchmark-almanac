import { guardSnapshot, parsePdfRows, pdfText, sliceBetween } from '../lib/boards/pb2-acle-tables.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const PDF_URL = 'https://aclanthology.org/2025.emnlp-main.905.pdf';
const PAPER_URL = 'https://arxiv.org/abs/2505.09701';

export default {
  benchmark: 'factrbench',
  static: 'paper',
  url: PAPER_URL,
  feed: PDF_URL,
  terms: 'Static paper results from FactRBench (EMNLP 2025, Table 3), licensed under CC BY 4.0.',
  parts: {
    overall_precision: { name: 'Overall Precision', group: 'Overall', unit: '%', better: 'higher' },
    overall_recall: { name: 'Overall Recall', group: 'Overall', unit: '%', better: 'higher' },
    factbench_precision: { name: 'FactBench Precision', group: 'FactBench', unit: '%', better: 'higher' },
    factbench_recall: { name: 'FactBench Recall', group: 'FactBench', unit: '%', better: 'higher' },
    factbench_f1: { name: 'FactBench F1', group: 'FactBench', unit: '%', better: 'higher' },
    reddit_precision: { name: 'Reddit Precision', group: 'Reddit', unit: '%', better: 'higher' },
    reddit_recall: { name: 'Reddit Recall', group: 'Reddit', unit: '%', better: 'higher' },
    reddit_f1: { name: 'Reddit F1', group: 'Reddit', unit: '%', better: 'higher' },
  },
  headline:
    'Overall long-form factuality F1 (%) across FactBench and Reddit prompts in Table 3 of the FactRBench paper (EMNLP 2025). Higher is better. All open-weight models use their instruct versions per Table 3, and GPT-4o uses checkpoint 2024-05-13 per Appendix A.5. Undated Claude 3.5 Sonnet, Gemini 1.5 Flash, Mistral-7B, and Mistral-123B checkpoints are guarded.',
  aliases: {
    'GPT-4o (2024-05-13)': 'gpt-4o-may-2024',
    'Llama3.1-8B': 'llama-3-1-8b',
    'Llama3.1-70B': 'llama-3-1-70b-instruct',
    'Llama3.1-405B': 'llama-3-1-405b',
    'Qwen2.5-32B': 'qwen2-5-32b',
    'Qwen2.5-72B': 'qwen2-5-72b',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(PDF_URL);
    const sec = sliceBetween(text, /Model\s+Overall\s+FactBench\s+Reddit/i, /Table 3:/i, 5000).replace(/[∗*]/g, '');
    const parsed = parsePdfRows(sec, { minNums: 9, maxNums: 9 });
    const rows = parsed.map((r) => {
      const [op, or_, of1, fp, fr, ff1, rp, rr, rf1] = r.nums;
      let model = r.label;
      if (/^GPT4o$/i.test(model)) model = 'GPT-4o (2024-05-13)';
      else if (/^Mistral-123B$/i.test(model)) model = 'Mistral Large 123B (snapshot unspecified)';
      else if (/^Mistral-24B$/i.test(model)) model = 'Mistral-24B-Instruct (snapshot unspecified)';
      else model = guardSnapshot(model);
      return {
        model,
        score: of1,
        metrics: {
          overall_precision: op,
          overall_recall: or_,
          factbench_precision: fp,
          factbench_recall: fr,
          factbench_f1: ff1,
          reddit_precision: rp,
          reddit_recall: rr,
          reddit_f1: rf1,
        },
      };
    });
    if (rows.length < 10) throw new Error(`factrbench: expected >=10 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
