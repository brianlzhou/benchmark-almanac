import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperChartRows } from '../lib/boards/arxiv-throttled.ts';

// PDF page 29 lines 1–16 (Figure 24, both panels). PDF page 29 lines 42–49 (Figure 24 discussion). PDF page 30 lines 1–24 (Figure 25, second and fourth bars per model). PDF page 11 lines 18–42 (Table 2 and preceding exceptions). PDF page 15 lines 1–44 (Figure 8, center middle panel, model colors in legend order). PDF page 28 lines 3–21 (Table 3). PDF page 28 lines 24–36 (Table 4, line 30).

// Eureka evaluates the task independently. The Phi report supplies only Microsoft’s own runs here.
const rows: LeaderboardRow[] = [
  {"metrics": {"best": 71.3, "constraints": 77.1}, "model": "Claude 3.5 Sonnet 2024-10-22", "score": 50.5, "setting": "Eureka report · Average Pass@1, temperature 1.0, 4096 tokens", "trials": 5},
  {"metrics": {"best": 93.3, "constraints": 95.3}, "model": "Claude 3.7 Sonnet 2025-02-19", "score": 88.5, "setting": "Eureka report · Average Pass@1, temperature 1.0, 65536 tokens", "trials": 5},
  {"metrics": {"best": 91.8, "constraints": 85.0}, "model": "DeepSeek R1", "score": 79.2, "setting": "Eureka report · Average Pass@1, temperature 0.6, 65536 tokens", "trials": 5},
  {"metrics": {"best": 60.7, "constraints": 75.6}, "model": "Gemini 2.0 Pro Exp 2025-02-05", "score": 38.9, "setting": "Eureka report · Average Pass@1, temperature 1.0, 4096 tokens", "trials": 5},
  {"metrics": {"best": 89.2, "constraints": 87.0}, "model": "Gemini 2 Flash Thinking Exp 2025-01-21", "score": 67.7, "setting": "Eureka report · Average Pass@1, temperature 1.0, 32768 tokens", "trials": 5},
  {"metrics": {"best": 59.2, "constraints": 64.0}, "model": "GPT-4o 2024-08-06", "score": 27.9, "setting": "Eureka report · Average Pass@1, temperature 1.0, 4096 tokens", "trials": 5},
  {"metrics": {"best": 92.5, "constraints": 91.9}, "model": "O1 2024-12-17", "score": 86.1, "setting": "Eureka report · Average Pass@1", "trials": 5},
  {"metrics": {"best": 67.0, "constraints": 67.7}, "model": "O3-mini 2025-01-31", "score": 62.0, "setting": "Eureka report · Average Pass@1, high effort", "trials": 5},
  {"metrics": {"best": 59.2, "constraints": 76.3}, "model": "Llama 3.1 405B", "score": 34.3, "setting": "Eureka report · Average Pass@1, temperature 1.0, 4096 tokens", "trials": 5},
  {"model": "Phi-4", "score": 16, "setting": "Phi-4 report · Average Pass@1, temperature 0.8, 4096 tokens", "trials": 5},
  {"model": "Phi-4-reasoning", "score": 67.7, "setting": "Phi-4 report · Average Pass@1, temperature 0.8, 32768 tokens", "trials": 5},
  {"model": "Phi-4-reasoning-plus", "score": 65.6, "setting": "Phi-4 report · Average Pass@1, temperature 0.8, 32768 tokens", "trials": 5},
];

const board: Leaderboard = {
  benchmark: "ba-calendar",
  url: "https://arxiv.org/abs/2504.00294",
  feed: "https://arxiv.org/pdf/2504.00294",
  terms: "Microsoft publishes BA-Calendar results in Figures 24 and 25 of its Eureka study and Figure 8 of the Phi-4-reasoning report.",
  static: "paper",
  headline: "Microsoft reports average Pass@1 across five runs on 2,000 calendar problems. Every constraint must hold. The two reports use different maximum token limits.",
  stats: {
    best: {"better": "higher", "name": "Best of five", "unit": "%"},
    constraints: {"better": "higher", "name": "Constraints satisfied", "unit": "%"},
  },
  aliases: {"Claude 3.7 Sonnet 2025-02-19": "claude-3-7-sonnet", "Gemini 2 Flash Thinking Exp 2025-01-21": "gemini-2-0-flash-thinking-jan-2025", "DeepSeek R1": "deepseek-r1", "Claude 3.5 Sonnet 2024-10-22": "claude-3-5-sonnet-october-2024", "Gemini 2.0 Pro Exp 2025-02-05": "gemini-2-0-pro", "GPT-4o 2024-08-06": "gpt-4o-aug-2024", "O1 2024-12-17": "o1"},
  async fetch() {
    await paperChartRows("https://arxiv.org/pdf/2504.21318v1", "55bb6680dae0a133570f273cb5c2330880bf9a09fe53b74f1faa11fc027a5037", []);
    return paperChartRows(board.feed, "9d8f6717526e874e7e9ffefa139d28f0552d7645b48618c5317b578198083ecb", rows);
  },
};
export default board;
