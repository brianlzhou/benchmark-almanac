import type { Leaderboard, LeaderboardRow } from './types.ts';
import { verifyCardTable } from '../lib/boards/verified-card-table.ts';

// HTML table 1 Rows 0 through 2, Mobile Actions. HTML table 2 Mobile Actions On Device Performance, both rows.

const rows: LeaderboardRow[] = [
  {"model": "Base FunctionGemma model", "score": 58, "setting": "Base"},
  {"metrics": {"decode": 125.9, "prefill": 1718.0, "rss": 551.0, "size": 288.0, "ttft": 0.3}, "model": "Mobile Actions Fine-Tune", "score": 85, "setting": "Mobile Actions fine-tune"},
];

const board: Leaderboard = {
  benchmark: "mobile-actions",
  url: "https://huggingface.co/google/functiongemma-270m-it",
  feed: "https://huggingface.co/google/functiongemma-270m-it",
  terms: "Google publishes both Mobile Actions accuracy figures in the FunctionGemma 270M model card.",
  static: "paper",
  headline: "Google compares FunctionGemma before and after fine-tuning on held-out Mobile Actions examples. The separate Samsung S25 Ultra CPU test covers only the fine-tuned model.",
  stats: {
    decode: {"better": "higher", "name": "Decode rate", "unit": "tokens/s"},
    prefill: {"better": "higher", "name": "Prefill rate", "unit": "tokens/s"},
    rss: {"better": "lower", "name": "Peak RSS memory (MB)"},
    size: {"better": "lower", "name": "Model size (MB)"},
    ttft: {"better": "lower", "name": "Time to first token", "unit": "seconds"},
  },
  async fetch() {
    await verifyCardTable(board.feed, "Base FunctionGemma model", "Impact on Performance after Fine-tuning on Mobile Actions Dataset", "d3602857d744e76d040cbaca6e3e9c2f9aa43b56943e03a2ce9879f7cd56bee8", {"from": "On-Device Performance of the Gemma 270m Fine-tuned Use Cases", "until": "Tiny Garden On Device Performance", "hash": "b522661652921e6302434f18c041b8ed4b9e9878afd308b35e9ee24b76f165dd"});
    return structuredClone(rows);
  },
};
export default board;
