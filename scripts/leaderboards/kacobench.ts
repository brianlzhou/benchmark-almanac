import { cleanCell, pdfText, sliceBetween } from '../lib/boards/pb2-waveb-tables.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const PDF_URL = 'https://arxiv.org/pdf/2612.05286';
const PAPER_URL = 'https://arxiv.org/abs/2612.05286';

export default {
  benchmark: 'kacobench',
  static: 'paper',
  url: PAPER_URL,
  feed: PDF_URL,
  terms: 'Static paper results from KACoBench (arXiv:2612.05286, Table 2).',
  parts: {
    l1Ge2x: { name: 'L1 >= 2x Speedup', group: 'Speedup >= 2x', unit: '%', better: 'higher' },
    l2Ge2x: { name: 'L2 >= 2x Speedup', group: 'Speedup >= 2x', unit: '%', better: 'higher' },
    l3Ge2x: { name: 'L3 >= 2x Speedup', group: 'Speedup >= 2x', unit: '%', better: 'higher' },
    l1Ge4x: { name: 'L1 >= 4x Speedup', group: 'Speedup >= 4x', unit: '%', better: 'higher' },
    l2Ge4x: { name: 'L2 >= 4x Speedup', group: 'Speedup >= 4x', unit: '%', better: 'higher' },
    l3Ge4x: { name: 'L3 >= 4x Speedup', group: 'Speedup >= 4x', unit: '%', better: 'higher' },
  },
  stats: {
    overallScore: { name: 'Overall Benchmark Score', unit: 'score', better: 'higher' },
    l1Score: { name: 'L1 Score', unit: 'score', better: 'higher' },
    l2Score: { name: 'L2 Score', unit: 'score', better: 'higher' },
    l3Score: { name: 'L3 Score', unit: 'score', better: 'higher' },
  },
  headline:
    'Overall kernel pass rate (%) across all 203 Ascend kernel optimization cases (L1, L2, and L3) in Table 2 of the KACoBench paper (arXiv:2612.05286), with per-level >=2x and >=4x speedup rates in parts and overall and per-level benchmark scores in stats. Higher is better. Undated DeepSeek-V4.1-Flash is kept unaliased.',
  aliases: {
    'Claude Opus 5': 'claude-opus-5',
    'Kimi K3': 'kimi-k3',
    'GPT-6.1 Sol': 'gpt-6-1-sol',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(PDF_URL);
    const sec = sliceBetween(
      text,
      /Table 2\s+Main results on KACoBench/i,
      /fixed weights and compiling kernels/i,
      2500,
    );
    const rows: LeaderboardRow[] = [];
    const rowRe = /^\s*([A-Za-z][A-Za-z0-9.\- ]+?)\s+((?:\d+\.\d+\s+){10}\d+\.\d+)\s*$/;
    for (const line of sec.split(/\r?\n/)) {
      const m = line.match(rowRe);
      if (!m) continue;
      const rawName = cleanCell(m[1]);
      if (/^LLM$/i.test(rawName)) continue;
      const nums = m[2].trim().split(/\s+/).map(Number);
      if (nums.length !== 11) continue;
      const [l1Score, l1Ge2x, l1Ge4x, l2Score, l2Ge2x, l2Ge4x, l3Score, l3Ge2x, l3Ge4x, overallScore, passPct] = nums;
      const model = /^DeepSeek-V4\.1-Flash$/i.test(rawName) ? 'DeepSeek-V4.1-Flash (snapshot unspecified)' : rawName;
      rows.push({
        model,
        score: passPct,
        metrics: {
          l1Ge2x,
          l2Ge2x,
          l3Ge2x,
          l1Ge4x,
          l2Ge4x,
          l3Ge4x,
          overallScore,
          l1Score,
          l2Score,
          l3Score,
        },
      });
    }
    if (rows.length !== 5) throw new Error(`kacobench: expected 5 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
