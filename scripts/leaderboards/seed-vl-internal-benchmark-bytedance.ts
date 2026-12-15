import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperChartRows } from '../lib/boards/arxiv-throttled.ts';

// PDF page 29 lines 28–52 (Table 10).

const rows: LeaderboardRow[] = [
  {"metrics": {"agent": 63.1, "atomic": 69.6, "caption": 47.7, "code": 44.0, "document": 73.1, "knowledge": 64.9, "ocr": 67.2, "ood": 44.1, "perception": 63.0, "reasoning": 47.6, "recognition": 72.4, "stem": 63.3, "tob": 47.1}, "model": "Seed1.5-VL", "score": 59.3, "setting": "thinking"},
];

const board: Leaderboard = {
  benchmark: "seed-vl-internal-benchmark-bytedance",
  url: "https://arxiv.org/abs/2505.07062",
  feed: "https://arxiv.org/pdf/2505.07062",
  terms: "ByteDance publishes these weighted results in Table 10 of the Seed1.5-VL technical report.",
  static: "paper",
  headline: "ByteDance reports a weighted percentage across 13 capabilities in its Seed1.5-VL comparison. The benchmark changes over time.",
  parts: {
    agent: {"better": "higher", "group": "Capability", "name": "Agent", "unit": "%"},
    atomic: {"better": "higher", "group": "Capability", "name": "Atomic Instruction Following", "unit": "%"},
    caption: {"better": "higher", "group": "Capability", "name": "Caption & Counterfactual", "unit": "%"},
    code: {"better": "higher", "group": "Capability", "name": "Code", "unit": "%"},
    document: {"better": "higher", "group": "Capability", "name": "Document & Diagram Understanding", "unit": "%"},
    knowledge: {"better": "higher", "group": "Capability", "name": "Knowledge", "unit": "%"},
    ocr: {"better": "higher", "group": "Capability", "name": "OCR", "unit": "%"},
    ood: {"better": "higher", "group": "Capability", "name": "OOD", "unit": "%"},
    perception: {"better": "higher", "group": "Capability", "name": "Perception", "unit": "%"},
    reasoning: {"better": "higher", "group": "Capability", "name": "Reasoning", "unit": "%"},
    recognition: {"better": "higher", "group": "Capability", "name": "Recognition", "unit": "%"},
    stem: {"better": "higher", "group": "Capability", "name": "STEM", "unit": "%"},
    tob: {"better": "higher", "group": "Capability", "name": "ToB", "unit": "%"},
  },
  async fetch() {
    return paperChartRows(board.feed, "31f4a473f3653102aa2db5c13c9cfad6e667fe0a5440d2916a02e086b9f1d5e4", rows);
  },
};
export default board;
