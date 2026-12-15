import type { Leaderboard, LeaderboardRow } from './types.ts';
import { guardSnapshot, parsePdfRows, pdfText, sliceBetween } from '../lib/boards/np-cn-tables.ts';

const board: Leaderboard = {
  benchmark: 'hmer-bench',
  static: 'paper',
  url: 'https://proceedings.mlr.press/v306/jiang26bg.html',
  feed: 'https://raw.githubusercontent.com/mlresearch/v306/main/assets/jiang26bg/jiang26bg.pdf',
  terms: 'Table 3 from the HMER-Bench paper in ICML 2026 (PMLR v306).',
  headline: 'Average visual-equivalence expression recognition rate (ExpRate@CDM) across 11 formula categories.',
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(this.feed);
    const rawSec = sliceBetween(text, /Table 3\.\s*ExpRate@CDM/, /\(ours\)/, 6000);
    const sec = rawSec
      .split(/\r?\n/)
      .map((l) => l.replace(/\s+(?:-|\d+(?:\.\d+)?B)\s*$/, ''))
      .join('\n');
    const parsed = parsePdfRows(sec, { minNums: 12, maxNums: 12 });
    return parsed.map((r) => ({
      model: guardSnapshot(r.label.replace(/^Qwen3-VL-235B-Instruct$/i, 'Qwen3-VL-235B-A22B-Instruct')),
      score: r.nums[11],
    }));
  },
};

export default board;
