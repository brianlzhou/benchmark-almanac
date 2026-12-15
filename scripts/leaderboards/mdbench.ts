import { guardSnapshot, parsePdfRows, pdfText, sliceBetween } from '../lib/boards/pb2-acld-tables.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const PDF_URL = 'https://aclanthology.org/2025.findings-acl.1312.pdf';
const PAPER_URL = 'https://arxiv.org/abs/2506.14927';

// Exact snapshots verified in Section 4 (lines 373-379 of 2025.findings-acl.1312.pdf)
const EXACT_MODEL: Record<string, string> = {
  'LLaMA-3-8B-Instruct': 'LLaMA-3-8B-Instruct',
  'LLaMA-3-70B-Instruct': 'LLaMA-3-70B-Instruct',
  'Claude-3-Opus': 'claude-3-opus-20240229',
  'Claude-3.5-Sonnet': 'claude-3-5-sonnet-20240620',
  'Gemini-1.5-Pro': 'gemini-1.5-pro-preview-0514',
  'Gemini-2.5-Flash': 'gemini-2.5-flash-preview-05-20',
  'GPT-3.5-Turbo': 'gpt-3.5-turbo-16k-0613',
  'GPT-4o': 'gpt-4o-2024-08-06',
  'GPT-o1': 'o1-2024-12-17',
};

export default {
  benchmark: 'mdbench',
  static: 'paper',
  url: PAPER_URL,
  feed: PDF_URL,
  terms: 'Static paper results from MDBench (ACL 2025 Findings, 2025.findings-acl.1312, Table 3), licensed under CC BY 4.0.',
  parts: {
    acc_zs: { name: 'Zero-Shot Accuracy', group: 'Accuracy', unit: '%' },
    acc_zs_cot: { name: 'Zero-Shot CoT Accuracy', group: 'Accuracy', unit: '%' },
    acc_os: { name: 'One-Shot Accuracy', group: 'Accuracy', unit: '%' },
    acc_os_cot: { name: 'One-Shot CoT Accuracy', group: 'Accuracy', unit: '%' },
    em_zs: { name: 'Zero-Shot Exact Match', group: 'Exact Match', unit: '%' },
    em_zs_cot: { name: 'Zero-Shot CoT Exact Match', group: 'Exact Match', unit: '%' },
    em_os: { name: 'One-Shot Exact Match', group: 'Exact Match', unit: '%' },
    em_os_cot: { name: 'One-Shot CoT Exact Match', group: 'Exact Match', unit: '%' },
  },
  stats: {
    em_overall: { name: 'Overall Exact Match', unit: '%', better: 'higher' },
  },
  aliases: {
    'LLaMA-3-8B-Instruct': 'llama-3-8b',
    'LLaMA-3-70B-Instruct': 'llama-3-70b',
    'claude-3-opus-20240229': 'claude-3-opus',
    'claude-3-5-sonnet-20240620': 'claude-3-5-sonnet',
    'gemini-1.5-pro-preview-0514': 'gemini-1-5-pro-may-2024',
    'gemini-2.5-flash-preview-05-20': 'gemini-2-5-flash-may-2025',
    'gpt-3.5-turbo-16k-0613': 'gpt-3-5-turbo-16k',
    'gpt-4o-2024-08-06': 'gpt-4o-aug-2024',
    'o1-2024-12-17': 'o1',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(PDF_URL);
    const sec = sliceBetween(
      text,
      /Model\s+Zero-shot\s+Zero-shot CoT\s+One-shot\s+One-shot CoT\s+Overall/i,
      /Table 3:\s*Document Reasoning Overall Results/i,
      4000,
    );
    const parsed = parsePdfRows(sec, {
      minNums: 5,
      maxNums: 5,
      skipRe: /^(?:Model|Zero-shot)/i,
    });
    if (parsed.length !== 18) throw new Error(`mdbench: expected 18 rows (9 EM + 9 Acc), got ${parsed.length}`);
    const emRows = parsed.slice(0, 9);
    const accRows = parsed.slice(9, 18);
    const emByModel = new Map(emRows.map((r) => [r.label, r.nums]));
    const rows: LeaderboardRow[] = accRows.map((r) => {
      const em = emByModel.get(r.label);
      if (!em) throw new Error(`mdbench: missing EM row for ${r.label}`);
      const [accZs, accZsCot, accOs, accOsCot, accOverall] = r.nums;
      const [emZs, emZsCot, emOs, emOsCot, emOverall] = em;
      const mapped = EXACT_MODEL[r.label] ?? r.label;
      return {
        model: guardSnapshot(mapped),
        score: accOverall,
        metrics: {
          acc_zs: accZs,
          acc_zs_cot: accZsCot,
          acc_os: accOs,
          acc_os_cot: accOsCot,
          em_zs: emZs,
          em_zs_cot: emZsCot,
          em_os: emOs,
          em_os_cot: emOsCot,
          em_overall: emOverall,
        },
      };
    });
    return rows;
  },
} satisfies Leaderboard;
