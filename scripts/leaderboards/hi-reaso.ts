import type { Leaderboard, LeaderboardRow } from './types.ts';
import { cleanCell, guardSnapshot, isRefRow, pdfText, sliceBetween } from '../lib/boards/np-acl5a-tables.ts';

const FEED = 'https://aclanthology.org/2026.findings-emnlp.481.pdf';

// GPT-4o and Gemini-2.0-Flash omit snapshot dates in the paper and remain guarded via guardSnapshot.
const MODEL_MAP: Record<string, string> = {
  'Mathstral-7B': 'Mathstral 7B',
  'Llama-3.3-70B': 'Llama-3.3-70B-Instruct',
  'DeepSeek-R1-Distill-Llama-70B': 'DeepSeek-R1-Distill-Llama-70B',
  'Qwen2.5-Math-72B': 'Qwen2.5-Math-72B-Instruct',
  'InternLM-Math-7B': 'InternLM2-Math-7B',
  'GPT-5.2': 'GPT-5.2',
  'Gemini-3.1-Pro': 'Gemini 3.1 Pro',
  'Claude-Opus-4.5': 'Claude Opus 4.5',
};

const board: Leaderboard = {
  benchmark: 'hi-reaso',
  static: 'paper',
  url: 'https://aclanthology.org/2026.findings-emnlp.481/',
  feed: FEED,
  terms: 'Table 3 from the HI-REASO Findings of EMNLP 2026 paper (ACL Anthology, CC BY 4.0).',
  headline: 'Average Exact-Match accuracy (%) over two evaluation runs across six Hindi mathematical and numerical reasoning task categories under HNaP, XLP, and XCoT prompting (Table 3), with per-category accuracy in parts.',
  parts: {
    ca: { name: 'Commonsense Arithmetic (CA)', unit: '%' },
    ds: { name: 'Domain-Specific (DS)', unit: '%' },
    cq: { name: 'Comparison Questions (CQ)', unit: '%' },
    fib: { name: 'Fill-in-the-Blanks (FiB)', unit: '%' },
    qnli: { name: 'Quantitative NLI (QNLI)', unit: '%' },
    awp: { name: 'Arithmetic Word Problems (AWP)', unit: '%' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(FEED);
    const sec = sliceBetween(text, /Table 3:\s*Comparison of LLM performance across prompting strategies/, /Human Baseline/, 4500);
    let setting = '';
    const rows: LeaderboardRow[] = [];
    for (const line of sec.split(/\r?\n/)) {
      const sm = line.match(/^\s*(HNaP|XLP|XCoT)\s*$/);
      if (sm) {
        setting = sm[1];
        continue;
      }
      if (!setting) continue;
      const m = line.match(/^\s*([A-Za-z][A-Za-z0-9.\-]+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s*$/);
      if (!m) continue;
      const raw = cleanCell(m[1]);
      if (!raw || isRefRow(raw)) continue;
      rows.push({
        model: MODEL_MAP[raw] ?? guardSnapshot(raw),
        setting,
        score: Number(m[8]),
        trials: 2,
        metrics: {
          ca: Number(m[2]),
          ds: Number(m[3]),
          cq: Number(m[4]),
          fib: Number(m[5]),
          qnli: Number(m[6]),
          awp: Number(m[7]),
        },
      });
    }
    if (rows.length < 30) throw new Error(`HI-REASO Table 3 parse incomplete: ${rows.length}`);
    return rows;
  },
};

export default board;
