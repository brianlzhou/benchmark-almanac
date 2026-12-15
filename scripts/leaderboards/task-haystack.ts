import type { Leaderboard, LeaderboardRow } from './types.ts';
import { cleanCell, guardSnapshot, isRefRow, parsePdfRows, pdfText, sliceBetween } from '../lib/boards/np-nac-tables.ts';

// Exact model checkpoints listed in Appendix A.4 of the paper
const MODEL_MAP: Record<string, string> = {
  'GPT-3.5-Turbo (16k)': 'gpt-3.5-turbo-0125',
  'GPT-4o (128k)': 'gpt-4o-2024-05-13',
  'Gemini-1.5-Flash (1048k)': 'gemini-1.5-flash-001',
  'Llama-3.1-70B (128k)': 'Llama-3.1-70B-Instruct',
  'Llama-3-8B (1048k)': 'Llama-3-8B-Instruct-Gradient-1048k',
  'Llama-3-70B (1048k)': 'Llama-3-70B-Instruct-Gradient-1048k',
  'Cmd-R-35B (128k)': 'Command R',
  'Mistral-7B (32k)': 'Mistral-7B-Instruct-v0.2',
  'Llama-2-7B (32k)': 'Llama-2-7B-32K-Instruct',
  'Llama-2-7B (80k)': 'Llama-2-7B-80K',
  'Yi-6B (200k)': 'Yi-6B-200K',
  'Yi-9B (200k)': 'Yi-9B-200K',
  'Yi-34B (200k)': 'Yi-34B-200K',
  'FILM-7B (32k)': 'FILM-7B',
};

const board: Leaderboard = {
  benchmark: 'task-haystack',
  static: 'paper',
  url: 'https://neurips.cc/virtual/2024/poster/97545',
  feed: 'https://proceedings.neurips.cc/paper_files/paper/2024/file/1cc8db5884a7474b4771762b6f0c8ee1-Paper-Datasets_and_Benchmarks_Track.pdf',
  terms: 'Table 2 (with exact model checkpoints from Appendix A.4) from the Task Haystack paper in NeurIPS 2024 Datasets and Benchmarks Track (CC BY 4.0).',
  headline: '4-shot (16k context) Lifelong ICL accuracy (L-acc) across 16 tasks in Task Haystack.',
  stats: {
    pass4shot: { name: '4-Shot Pass Rate', unit: '%' },
    lAcc8shot: { name: '8-Shot (32k) L-acc', unit: '%' },
    pass8shot: { name: '8-Shot (32k) Pass Rate', unit: '%' },
    lAcc2shot: { name: '2-Shot (8k) L-acc', unit: '%' },
    lAcc1shot: { name: '1-Shot (4k) L-acc', unit: '%' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(this.feed);
    const sec = sliceBetween(text, /Table\s+2:\s*Main Results:\s*Fixing 16 Tasks/, /Lifelong ICL Acc|Excel/, 6000);
    const parsed = parsePdfRows(sec, 10, 14);
    const rows: LeaderboardRow[] = [];
    for (const r of parsed) {
      if (r.nums.length !== 13) continue;
      const key = cleanCell(r.label);
      if (!key || isRefRow(key)) continue;
      // Columns: [0]=0s S-acc, [1..3]=1s S/L/pass, [4..6]=2s S/L/pass, [7..9]=4s S/L/pass, [10..12]=8s S/L/pass
      const l4 = r.nums[8];
      if (!Number.isFinite(l4)) continue;
      rows.push({
        model: MODEL_MAP[key] ?? guardSnapshot(key),
        score: l4,
        metrics: {
          ...(Number.isFinite(r.nums[9]) ? { pass4shot: r.nums[9] } : {}),
          ...(Number.isFinite(r.nums[11]) ? { lAcc8shot: r.nums[11] } : {}),
          ...(Number.isFinite(r.nums[12]) ? { pass8shot: r.nums[12] } : {}),
          ...(Number.isFinite(r.nums[5]) ? { lAcc2shot: r.nums[5] } : {}),
          ...(Number.isFinite(r.nums[2]) ? { lAcc1shot: r.nums[2] } : {}),
        },
      });
    }
    return rows;
  },
};

export default board;
