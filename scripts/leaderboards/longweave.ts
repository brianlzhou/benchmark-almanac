import { guardSnapshot, parsePdfRows, pdfText, sliceBetween } from '../lib/boards/pb2-acld-tables.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const PDF_URL = 'https://aclanthology.org/2025.findings-emnlp.549.pdf';
const PAPER_URL = 'https://aclanthology.org/2025.findings-emnlp.549/';

export default {
  benchmark: 'longweave',
  static: 'paper',
  url: PAPER_URL,
  feed: PDF_URL,
  terms: 'Static paper results from LongWeave (EMNLP 2025 Findings, 2025.findings-emnlp.549, Table 3), licensed under CC BY 4.0.',
  parts: {
    cf: { name: 'Code Fixing', group: 'Task', unit: '%' },
    biog: { name: 'Biography Generation', group: 'Task', unit: '%' },
    sr: { name: 'Sales Report Analysis', group: 'Task', unit: '%' },
    nw: { name: 'News Writing', group: 'Task', unit: '%' },
    kvg: { name: 'Key-Value Generation', group: 'Task', unit: '%' },
    sms: { name: 'Structured Markdown Synthesis', group: 'Task', unit: '%' },
    pr: { name: 'Paper Review', group: 'Task', unit: '%' },
    len_1k: { name: '1K Tokens', group: 'Output Length', unit: '%' },
    len_2k: { name: '2K Tokens', group: 'Output Length', unit: '%' },
    len_4k: { name: '4K Tokens', group: 'Output Length', unit: '%' },
    len_8k: { name: '8K Tokens', group: 'Output Length', unit: '%' },
  },
  aliases: {
    'Llama3-1-8B-Instruct': 'llama-3-1-8b',
    'Llama3-1-70B-Instruct': 'llama-3-1-70b-instruct',
    'Llama4-scout-17B-16e-Instruct': 'llama-4-scout',
    'Llama4-17b-128e-Instruct': 'llama-4-maverick',
    'Phi-4-mini-Instruct': 'phi-4-mini',
    'o3-mini-2025-01-31': 'o3-mini',
    'QWQ-plus-2025-03-05': 'qwq-plus',
    'Qwen2.5-3B-Instruct': 'qwen2-5-3b',
    'Qwen2.5-14B-Instruct': 'qwen2-5-14b',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(PDF_URL);
    const sec = sliceBetween(text, /Table 3:\s*Model performance summary/i, /Table 4:/i, 12000);
    const parsed = parsePdfRows(sec, {
      minNums: 12,
      maxNums: 12,
      skipRe: /^(?:Model|Task scores|CF\b)/i,
    });
    const rows: LeaderboardRow[] = parsed.map((r) => {
      const [cf, biog, sr, nw, kvg, sms, pr, len1k, len2k, len4k, len8k, avg] = r.nums;
      let label = r.label;
      let setting: string | undefined;
      if (/^Qwen3-(14B|32B)-Think$/i.test(label)) {
        label = label.replace(/-Think$/i, '');
        setting = 'thinking';
      } else if (/^Qwen3-(14B|32B)$/i.test(label)) {
        setting = 'non-thinking';
      }
      return {
        model: guardSnapshot(label),
        ...(setting ? { setting } : {}),
        score: avg,
        metrics: {
          cf,
          biog,
          sr,
          nw,
          kvg,
          sms,
          pr,
          len_1k: len1k,
          len_2k: len2k,
          len_4k: len4k,
          len_8k: len8k,
        },
      };
    });
    if (rows.length !== 25) throw new Error(`longweave: expected 25 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
