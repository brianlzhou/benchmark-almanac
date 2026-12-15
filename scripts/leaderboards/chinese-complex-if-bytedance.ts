import type { Leaderboard, LeaderboardRow } from './types.ts';
import { chartRows } from '../lib/boards/transcribed-chart.ts';

// Seed2.0 Model Card, pp. 11–12, Table 7, both rows and all nine published dimensions.
// Both names identify Seed releases in the model catalog.

const rows: LeaderboardRow[] = [
  {"model": "Seed-1.8", "score": 72.89, "metrics": {"format": 45.33, "conditional": 81.25, "content": 90.48, "phrasing": 75.0, "tone": 61.29, "emoji": 92.14, "fewshot": 55.78, "chinese": 77.67, "english": 62.05}},
  {"model": "Seed2.0 Pro", "score": 75.26, "metrics": {"format": 46.0, "conditional": 88.19, "content": 87.76, "phrasing": 85.31, "tone": 76.45, "emoji": 93.62, "fewshot": 65.31, "chinese": 80.0, "english": 67.41}},
];

const board: Leaderboard = {
  benchmark: "chinese-complex-if-bytedance",
  url: "https://lf3-static.bytednsdoc.com/obj/eden-cn/lapzild-tss/ljhwZthlaukjlkulzlp/seed2/0214/Seed2.0%20Model%20Card.pdf",
  feed: "https://lf3-static.bytednsdoc.com/obj/eden-cn/lapzild-tss/ljhwZthlaukjlkulzlp/seed2/0214/Seed2.0%20Model%20Card.pdf",
  terms: "ByteDance Seed publishes this comparison in its public model card. The reader checks the report digest before returning the fixed results.",
  static: "paper",
  headline: "ByteDance reports the overall score on 912 Chinese instruction-following cases. Its table gives nine of the seventeen weighted dimensions.",
  parts: {
    format: {"name": "Format", "unit": "%", "group": "Reported dimension", "better": "higher"},
    conditional: {"name": "Conditional", "unit": "%", "group": "Reported dimension", "better": "higher"},
    content: {"name": "Content", "unit": "%", "group": "Reported dimension", "better": "higher"},
    phrasing: {"name": "Phrasing", "unit": "%", "group": "Reported dimension", "better": "higher"},
    tone: {"name": "Tone", "unit": "%", "group": "Reported dimension", "better": "higher"},
    emoji: {"name": "Emoji", "unit": "%", "group": "Reported dimension", "better": "higher"},
    fewshot: {"name": "Few-shot", "unit": "%", "group": "Reported dimension", "better": "higher"},
    chinese: {"name": "Chinese", "unit": "%", "group": "Reported dimension", "better": "higher"},
    english: {"name": "English", "unit": "%", "group": "Reported dimension", "better": "higher"},
  },
  async fetch() {
    return chartRows(board.feed, "2e5654744368514e843864bb149cd24704b847e0417d494a5e827286ca39fe55", rows);
  },
};
export default board;
