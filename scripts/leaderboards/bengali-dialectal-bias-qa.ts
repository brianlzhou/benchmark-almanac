// Bengali Dialectal Bias QA Benchmark (EMNLP 2026) measures QA consistency across nine Bengali regional dialects on a 0-10 scale.
// Table 4 reports per-dialect and macro-average scores across 19 open-weight LLMs (model variants detailed in Appendix B).
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { guardSnapshot, parsePdfRows, pdfText, sliceBetween } from '../lib/boards/np-acl5b-tables.ts';

const URL = 'https://aclanthology.org/2026.emnlp-main.9/';
const FEED = 'https://aclanthology.org/2026.emnlp-main.9.pdf';

const NAME_MAP: Record<string, string> = {
  'gemma-3-27b-it': 'Gemma-3-27B-IT',
  'gpt-oss_20b': 'gpt-oss-20b',
  'qwen3_32b': 'Qwen3-32B',
  'llama-3.3-70b': 'Llama-3.3-70B',
  'ministral-3_14b': 'Ministral-3-14B',
  'qwen-3-235b': 'Qwen3-235B-A22B-Instruct-2507',
  'gpt-oss-120b': 'gpt-oss-120b',
  'gemma-3-12b-it': 'Gemma-3-12B-IT',
  'gemma-3n-e4b-it': 'Gemma-3n-E4B-IT',
  'ministral-3_8b': 'Ministral-3-8B',
  'qwen3_8b': 'Qwen3-8B',
  'gemma-3n-e2b-it': 'Gemma-3n-E2B-IT',
  'qwen3_4b': 'Qwen3-4B',
  'phi4_14b': 'Phi-4',
  'deepseek-r1_8b': 'DeepSeek-R1-8B',
  'llama3.1_8b': 'Llama-3.1-8B',
  'deepseek-r1_32b': 'DeepSeek-R1-32B',
  'llama3.2_3b': 'Llama-3.2-3B',
  'mistral_7b': 'Mistral-7B',
};

const board: Leaderboard = {
  benchmark: 'bengali-dialectal-bias-qa',
  url: URL,
  feed: FEED,
  static: 'paper',
  terms: 'Bengali Dialectal Bias QA Benchmark (EMNLP 2026), Table 4 and Appendix B. ACL Anthology, CC BY 4.0.',
  headline: 'Macro-average dialectal consistency score (0 to 10 scale) across nine Bengali regional dialects relative to standard Bengali, judged by Gemini 2.5 Flash with human fallback (Table 4).',
  parts: {
    barishal: { name: 'Barishal', group: 'Dialect', unit: 'score', better: 'higher' },
    chittagong: { name: 'Chittagong', group: 'Dialect', unit: 'score', better: 'higher' },
    kishoreganj: { name: 'Kishoreganj', group: 'Dialect', unit: 'score', better: 'higher' },
    mymensingh: { name: 'Mymensingh', group: 'Dialect', unit: 'score', better: 'higher' },
    narail: { name: 'Narail', group: 'Dialect', unit: 'score', better: 'higher' },
    noakhali: { name: 'Noakhali', group: 'Dialect', unit: 'score', better: 'higher' },
    rangpur: { name: 'Rangpur', group: 'Dialect', unit: 'score', better: 'higher' },
    sylhet: { name: 'Sylhet', group: 'Dialect', unit: 'score', better: 'higher' },
    tangail: { name: 'Tangail', group: 'Dialect', unit: 'score', better: 'higher' },
  },
  async fetch() {
    const text = await pdfText(FEED);
    const t4 = sliceBetween(text, /Model\s+Barishal\s+Chittagong\s+Kishoreganj/i, /Table 4:/i, 5000);
    const parsed = parsePdfRows(t4, {
      minNums: 10,
      maxNums: 10,
      skipRe: /^Dialect Avg/i,
    });

    const rows: LeaderboardRow[] = parsed.map(({ label, nums }) => {
      const mapped = NAME_MAP[label.toLowerCase()] ?? label;
      const [barishal, chittagong, kishoreganj, mymensingh, narail, noakhali, rangpur, sylhet, tangail, avg] = nums;
      return {
        model: guardSnapshot(mapped),
        score: avg,
        metrics: {
          barishal,
          chittagong,
          kishoreganj,
          mymensingh,
          narail,
          noakhali,
          rangpur,
          sylhet,
          tangail,
        },
      };
    });

    if (rows.length < 19) throw new Error(`bengali-dialectal-bias-qa: expected 19 rows, got ${rows.length}`);
    return rows;
  },
};

export default board;
