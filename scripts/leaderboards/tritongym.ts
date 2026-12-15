import type { Leaderboard, LeaderboardRow } from './types.ts';
import { cleanCell, guardSnapshot, pdfText, sliceBetween } from '../lib/boards/np-cn-tables.ts';

const MODEL_MAP: Record<string, string> = {
  'Claude-4.5': 'claude-sonnet-4-5-20250929',
  'GPT-5': 'gpt-5-2025-08-07',
  'Llama-4': 'Llama-4-Maverick-17B-128E-Instruct-FP8',
  'Qwen-3': 'Qwen3-Coder-480B-A35B-Instruct-FP8',
};

const board: Leaderboard = {
  benchmark: 'tritongym',
  static: 'paper',
  harnesses: 'system',
  reference: ['One-shot'],
  url: 'https://proceedings.mlr.press/v306/guan26d.html',
  feed: 'https://raw.githubusercontent.com/mlresearch/v306/main/assets/guan26d/guan26d.pdf',
  terms: 'Table 1 from the TritonGym paper in ICML 2026 (PMLR v306).',
  headline: 'Full benchmark Pass@1 across One-shot, Geak, and AlphaEvolve agentic workflows.',
  stats: {
    perfAt1: { name: 'Full Benchmark Perf@1', unit: 'score' },
    standardPass1: { name: 'Standard Samples Pass@1', unit: '%' },
    oodPass1: { name: 'OOD Samples Pass@1', unit: '%' },
    dslPass1: { name: 'DSL Samples Pass@1', unit: '%' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(this.feed);
    const sec = sliceBetween(text, /Table 1\.\s*Evaluation results of baseline workflows and LLM models/, /probabilistic verification/, 6000);
    const rows: LeaderboardRow[] = [];
    let harness = '';
    for (const line of sec.split(/\r?\n/)) {
      const hm = line.match(/^\s*(One-shot|Geak|AlphaEvolve)\s*\(avg\.\)/i);
      if (hm) {
        harness = hm[1];
        continue;
      }
      const m = line.match(
        /^\s*\+\s*(.+?)\s+(\d+(?:\.\d+)?)%\s+(\d+(?:\.\d+)?)\s+(\d+(?:\.\d+)?)%\s+(\d+(?:\.\d+)?)\s+(\d+(?:\.\d+)?)%\s+(\d+(?:\.\d+)?)\s+(\d+(?:\.\d+)?)%\s+(\d+(?:\.\d+)?)\s*$/,
      );
      if (!m || !harness) continue;
      const key = cleanCell(m[1]);
      rows.push({
        model: MODEL_MAP[key] ?? guardSnapshot(key),
        harness,
        score: Number(m[8]),
        metrics: {
          perfAt1: Number(m[9]),
          standardPass1: Number(m[2]),
          oodPass1: Number(m[4]),
          dslPass1: Number(m[6]),
        },
      });
    }
    return rows;
  },
};

export default board;
