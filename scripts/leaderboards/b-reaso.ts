import { guardSnapshot, parsePdfRows, pdfText, sliceBetween } from '../lib/boards/pb2-acld-tables.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const PDF_URL = 'https://aclanthology.org/2025.findings-emnlp.492.pdf';
const PAPER_URL = 'https://aclanthology.org/2025.findings-emnlp.492/';

export default {
  benchmark: 'b-reaso',
  static: 'paper',
  url: PAPER_URL,
  feed: PDF_URL,
  terms:
    'Static paper results from B-REASO (ACL Anthology 2025.findings-emnlp.492, Tables 2 and 3), licensed under CC BY 4.0.',
  parts: {
    social_science: { name: 'Social Science', group: 'Category', unit: '%', better: 'higher' },
    stem: { name: 'STEM', group: 'Category', unit: '%', better: 'higher' },
    humanities: { name: 'Humanities', group: 'Category', unit: '%', better: 'higher' },
    bangladesh_specific: { name: 'Bangladesh Specific', group: 'Category', unit: '%', better: 'higher' },
    other: { name: 'Other', group: 'Category', unit: '%', better: 'higher' },
  },
  headline:
    'Average accuracy (%) across all five subject categories in the five-shot Answer-Only (Table 2) and five-shot Chain-of-Thought (Table 3) settings of the B-REASO paper (ACL Anthology 2025.findings-emnlp.492). Undated Claude 3.5 Sonnet, GPT-4o, DeepSeek-V3, Command R, and PaLM-2 checkpoints are guarded.',
  aliases: {
    'Gemini-1.5-Pro-002': 'gemini-1-5-pro-sept-2024',
    'Amazon-Nova-Pro': 'amazon-nova-pro',
    'Palmyra-X-004': 'palmyra-x4',
    'Jamba-1.5-Large': 'jamba-1-5-large',
    'Solar-Pro': 'solar-pro',
    'Llama-3.1-405B-Instruct': 'llama-3-1-405b',
    'DBRX-Instruct': 'dbrx',
    'Arctic-Instruct': 'snowflake-arctic-instruct',
    'Gemma-7B': 'gemma-7b',
    'Yi-6B': 'yi-6b',
    'Qwen1.5-7B': 'qwen1-5-7b',
    'Phi-2': 'phi-2',
    'Mistral-7B-v0.1': 'mistral-7b-v0-1',
    'OLMo-7B': 'olmo-7b',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(PDF_URL);
    const parseTable = (sec: string, setting: string): LeaderboardRow[] => {
      const parsed = parsePdfRows(sec, {
        minNums: 6,
        maxNums: 6,
        skipRe: /^(?:Model|Science|Specific|Proprietary|Open-Weight|Table)/i,
      });
      return parsed.map((r) => {
        const [avg, social, stem, humanities, bangladesh, other] = r.nums;
        const normalized = /^PaLM-2$/i.test(r.label) ? 'PaLM-2 (size unspecified)' : r.label;
        return {
          model: guardSnapshot(normalized),
          setting,
          score: avg,
          metrics: {
            social_science: social,
            stem,
            humanities,
            bangladesh_specific: bangladesh,
            other,
          },
        };
      });
    };
    const secAO = sliceBetween(
      text,
      /Table 2:\s*Average accuracy \(%\) for five-shot in an AO setting/i,
      /5\.2\s+Performance on AO and CoT/i,
      5000,
    );
    const secCoT = sliceBetween(
      text,
      /Table 3:\s*Average accuracy \(%\) for five-shot in a CoT setting/i,
      /Table 4:\s*Average accuracy/i,
      5000,
    );
    const rows = [...parseTable(secAO, '5-shot AO'), ...parseTable(secCoT, '5-shot CoT')];
    if (rows.length < 38) throw new Error(`b-reaso: expected 38 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
