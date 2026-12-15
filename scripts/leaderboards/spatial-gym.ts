import type { Leaderboard, LeaderboardRow } from './types.ts';
import { pdfText } from '../lib/boards/pdf-text.ts';
import { num } from '../lib/html.ts';

const ARXIV = '2604.09338';

export default {
  benchmark: 'spatial-gym',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/pdf/${ARXIV}`,
  terms: 'Evaluation scores reported in Table 3 of arXiv:2604.09338 (Kaesberg et al., 2026).',
  headline: 'Overall solve accuracy (%) across 500 SPaRC spatial reasoning puzzles in the interactive Spatial-Gym setting (without backtracking) from Table 3 of arXiv:2604.09338.',
  aliases: {
    'GPT-OSS 120B': 'gpt-oss-120b',
    'Qwen 3 32B': 'qwen3-32b',
    'R1 Distill 32B': 'deepseek-r1-distill-qwen-32b',
    'Gemma 3 27B': 'gemma-3-27b',
    'Qwen 3 0.6B': 'qwen3-0-6b',
  },
  parts: {
    d1: 'Difficulty 1 (D1)',
    d2: 'Difficulty 2 (D2)',
    d3: 'Difficulty 3 (D3)',
    d4: 'Difficulty 4 (D4)',
    d5: 'Difficulty 5 (D5)',
  },
  stats: {
    avgSteps: { name: 'Average steps per puzzle', unit: 'count', better: 'lower' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const txt = await pdfText(`https://arxiv.org/pdf/${ARXIV}`);
    const t2Cap = txt.indexOf('Table 2: SPaRC results.');
    const t3Cap = txt.indexOf('Table 3: Spatial-Gym results.');
    if (t3Cap < 0) throw new Error('spatial-gym: Table 3 not found in PDF');
    const block = txt.slice(t2Cap >= 0 && t2Cap < t3Cap ? t2Cap : Math.max(0, t3Cap - 900), t3Cap);
    const lines = block.split(/\r?\n/);
    const rows: LeaderboardRow[] = [];
    for (const line of lines) {
      const m = line.match(/^\s*([A-Za-z][A-Za-z0-9 .\-]+?)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s*$/);
      if (!m) continue;
      const model = m[1].replace(/\s+/g, ' ').trim();
      const score = num(m[2]);
      if (!model || score === undefined) continue;
      rows.push({
        model,
        score,
        metrics: {
          d1: num(m[3])!,
          d2: num(m[4])!,
          d3: num(m[5])!,
          d4: num(m[6])!,
          d5: num(m[7])!,
          avgSteps: num(m[8])!,
        },
      });
    }
    if (rows.length !== 8) throw new Error(`spatial-gym: expected 8 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
