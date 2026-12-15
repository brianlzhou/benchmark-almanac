import type { Leaderboard, LeaderboardRow } from './types.ts';
import { guardSnapshot, isRefRow, pdfText, sliceBetween } from '../lib/boards/np-cnb-tables.ts';

const FEED = 'https://aclanthology.org/2025.findings-emnlp.302.pdf';

// Exact proprietary snapshots documented in footnotes 8 and 9 of the CQs-Gen paper.
const MODEL_MAP: Record<string, string> = {
  'DeepSeek-Llama-70B': 'DeepSeek-R1-Distill-Llama-70B',
  'DeepSeek-Llama-8B': 'DeepSeek-R1-Distill-Llama-8B',
  'claude-3-5-sonnet': 'Claude 3.5 Sonnet (October 2024)',
  'gpt-4o': 'GPT-4o-2024-08-06',
  'o4-mini': 'o4-mini-2025-04-16',
};

const board: Leaderboard = {
  benchmark: 'cqs-gen',
  static: 'paper',
  url: 'https://aclanthology.org/2025.findings-emnlp.302/',
  feed: FEED,
  terms: 'Table 3 from the CQs-Gen Findings of EMNLP 2025 paper (ACL Anthology, CC BY 4.0).',
  headline: 'Average useful critical question generation score (%) across STS, Claude, and Gemma3 reference-based evaluators (Table 3), with per-evaluator scores in parts.',
  parts: {
    stsRef: { name: 'STS Reference Score', unit: '%' },
    claudeRef: { name: 'Claude Reference Score', unit: '%' },
    gemma3Ref: { name: 'Gemma3 Reference Score', unit: '%' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(FEED);
    const sec = sliceBetween(text, /STS_ref\.\s+claude_ref\.\s+gemma3_ref\.\s+Average/, /Table 3:\s*Generation results/, 4000);
    const rows: LeaderboardRow[] = [];
    for (const line of sec.split(/\r?\n/)) {
      const m = line.match(/^\s*([A-Za-z][A-Za-z0-9.\-]+)\s+(\d+\.\d+)\s*±\s*\d+\.\d+\s+(\d+\.\d+)\s*±\s*\d+\.\d+\s+(\d+\.\d+)\s*±\s*\d+\.\d+\s+(\d+\.\d+)/);
      if (!m) continue;
      const raw = m[1].trim();
      if (isRefRow(raw)) continue;
      rows.push({
        model: MODEL_MAP[raw] ?? guardSnapshot(raw),
        score: Number(m[5]),
        metrics: {
          stsRef: Number(m[2]),
          claudeRef: Number(m[3]),
          gemma3Ref: Number(m[4]),
        },
      });
    }
    if (rows.length < 11) throw new Error('CQs-Gen Table 3 parse incomplete: ' + rows.length);
    return rows;
  },
};

export default board;
