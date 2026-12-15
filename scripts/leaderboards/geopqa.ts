import { pdfText, sliceBetween } from '../lib/boards/pb2-acld-tables.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const PDF_URL = 'https://aclanthology.org/2025.findings-emnlp.1400.pdf';
const PAPER_URL = 'https://arxiv.org/abs/2509.17437';

export default {
  benchmark: 'geopqa',
  static: 'paper',
  url: PAPER_URL,
  feed: PDF_URL,
  terms: `Static paper results from GeoPQA (EMNLP 2025 Findings, Table 2), licensed under CC BY 4.0.`,
  headline:
    'Accuracy (%) on the GeoPQA geometric perception benchmark from Table 2 of the GeoPQA paper (EMNLP 2025 Findings), comparing base Qwen2.5-VL-3B-Instruct against its reinforcement-learning variants trained with perception, reasoning, and two-stage perception-then-reasoning objectives.',
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(PDF_URL);
    const sec = sliceBetween(text, /Model\s+GeoPQA/i, /Table 2:\s*Performance of Qwen2\.5-VL-3B-Instruct/i, 2000);
    const rows: { model: string; score: number }[] = [];
    for (const line of sec.split(/\r?\n/)) {
      const right = line.slice(55);
      const m = right.match(
        /^\s*(Qwen2\.5-VL-3B-Instruct|w\/\s+Perception followed by Reasoning|w\/\s+Perception|w\/\s+Reasoning)\s+(\d+(?:\.\d+)?)\s*$/,
      );
      if (!m) continue;
      const raw = m[1].trim();
      let model = raw;
      if (/^w\/\s+Perception followed by Reasoning$/i.test(raw)) model = 'Qwen2.5-VL-3B-Instruct+GeoPQA-RL-Perception-Reasoning';
      else if (/^w\/\s+Perception$/i.test(raw)) model = 'Qwen2.5-VL-3B-Instruct+GeoPQA-RL-Perception';
      else if (/^w\/\s+Reasoning$/i.test(raw)) model = 'Qwen2.5-VL-3B-Instruct+GeoPQA-RL-Reasoning';
      rows.push({ model, score: Number(m[2]) });
    }
    if (rows.length < 4) throw new Error(`geopqa: expected 4 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
