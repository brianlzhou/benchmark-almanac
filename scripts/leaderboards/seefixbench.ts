import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperChartRows } from '../lib/boards/arxiv-throttled.ts';

// Table 2 gives defect F1 across five categories on all 180 test cases. The authors average fine-tuned scores across three training seeds. Evidence support is undefined when a model reports no finding.
const digest = 'ca5d246a2ebf2b8c40ba8962639aa350ad23c3cdaf1fdd58740d53c8f5ed8229';
const rows: LeaderboardRow[] = [
  {"model": "Qwen3-VL-2B", "score": 0.0, "metrics": {"localization": 0.0}, "setting": "Zero-shot", "trials": 1},
  {"model": "Qwen3-VL-2B (SeeFixBench Ordinary SFT)", "score": 27.9, "metrics": {"localization": 33.0, "support": 0.0}, "setting": "Ordinary SFT", "trials": 3},
  {"model": "Qwen3-VL-2B (SeeFixBench Evidence SFT)", "score": 25.0, "metrics": {"localization": 23.2, "support": 21.5}, "setting": "Evidence SFT", "trials": 3},
  {"model": "Qwen3-VL-4B", "score": 0.0, "metrics": {"localization": 0.0}, "setting": "Zero-shot", "trials": 1},
  {"model": "Qwen3-VL-4B (SeeFixBench Ordinary SFT)", "score": 17.9, "metrics": {"localization": 22.3, "support": 0.0}, "setting": "Ordinary SFT", "trials": 3},
  {"model": "Qwen3-VL-4B (SeeFixBench Evidence SFT)", "score": 22.1, "metrics": {"localization": 31.5, "support": 29.9}, "setting": "Evidence SFT", "trials": 3},
  {"model": "Qwen3-VL-8B", "score": 0.0, "metrics": {"localization": 0.0}, "setting": "Zero-shot", "trials": 1},
  {"model": "Qwen3-VL-8B (SeeFixBench Ordinary SFT)", "score": 36.4, "metrics": {"localization": 46.0, "support": 0.0}, "setting": "Ordinary SFT", "trials": 3},
  {"model": "Qwen3-VL-8B (SeeFixBench Evidence SFT)", "score": 20.5, "metrics": {"localization": 31.0, "support": 28.9}, "setting": "Evidence SFT", "trials": 3},
  {"model": "Qwen3.8-27B", "score": 4.5, "metrics": {"localization": 1.8, "support": 0.0}, "setting": "Zero-shot, thinking", "trials": 1},
  {"model": "Kimi K3", "score": 13.2, "metrics": {"localization": 12.0, "support": 3.2}, "setting": "Zero-shot, thinking", "trials": 1},
];

const board: Leaderboard = {
  "benchmark": "seefixbench",
  "url": "https://arxiv.org/pdf/2612.20801",
  "feed": "https://arxiv.org/pdf/2612.20801",
  "static": "paper",
  "terms": "The authors publish these results in their paper on arXiv. The reader checks the source digest before returning the transcribed numbers.",
  "headline": "Table 2 gives defect F1 across five categories on all 180 test cases. The authors average fine-tuned scores across three training seeds. Evidence support is undefined when a model reports no finding.",
  "stats": {
    "localization": {
      "name": "Part localization F1",
      "unit": "%",
      "better": "higher"
    },
    "support": {
      "name": "Evidence support",
      "unit": "%",
      "better": "higher"
    }
  },
  fetch: () => paperChartRows(board.feed, digest, rows),
};

export default board;
