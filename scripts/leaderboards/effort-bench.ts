// Liu et al., EFFORT-Bench, Table 1 and Appendix C. A change to the source requires fresh transcription.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperChartRows } from '../lib/boards/arxiv-throttled.ts';
const rows: LeaderboardRow[] = [
  {
    "model": "GPT-5.5",
    "score": 26.49,
    "setting": "A · Opening characteristics",
    "open": false
  },
  {
    "model": "GPT-5.5",
    "score": 21.94,
    "setting": "H · Historical progress",
    "open": false
  },
  {
    "model": "GPT-5.5",
    "score": 20.77,
    "setting": "T · Timing",
    "open": false
  },
  {
    "model": "GPT-5.5",
    "score": 21.68,
    "setting": "K · Matter composition",
    "open": false
  },
  {
    "model": "GPT-5.5",
    "score": 20.37,
    "setting": "B · Structured information",
    "open": false
  },
  {
    "model": "GPT-5.5",
    "score": 19.62,
    "setting": "C · Structured information with narratives",
    "open": false
  },
  {
    "model": "Gemini 3.1 FL",
    "score": 32.13,
    "setting": "A · Opening characteristics",
    "open": false
  },
  {
    "model": "Gemini 3.1 FL",
    "score": 29.39,
    "setting": "H · Historical progress",
    "open": false
  },
  {
    "model": "Gemini 3.1 FL",
    "score": 23.58,
    "setting": "T · Timing",
    "open": false
  },
  {
    "model": "Gemini 3.1 FL",
    "score": 29.14,
    "setting": "K · Matter composition",
    "open": false
  },
  {
    "model": "Gemini 3.1 FL",
    "score": 24.19,
    "setting": "B · Structured information",
    "open": false
  },
  {
    "model": "Gemini 3.1 FL",
    "score": 21.33,
    "setting": "C · Structured information with narratives",
    "open": false
  },
  {
    "model": "GPT-4o-mini",
    "score": 48.33,
    "setting": "A · Opening characteristics",
    "open": false
  },
  {
    "model": "GPT-4o-mini",
    "score": 27.36,
    "setting": "H · Historical progress",
    "open": false
  },
  {
    "model": "GPT-4o-mini",
    "score": 24.21,
    "setting": "T · Timing",
    "open": false
  },
  {
    "model": "GPT-4o-mini",
    "score": 26.52,
    "setting": "K · Matter composition",
    "open": false
  },
  {
    "model": "GPT-4o-mini",
    "score": 24.76,
    "setting": "B · Structured information",
    "open": false
  },
  {
    "model": "GPT-4o-mini",
    "score": 25.83,
    "setting": "C · Structured information with narratives",
    "open": false
  },
  {
    "model": "Claude Haiku",
    "score": 27.28,
    "setting": "A · Opening characteristics",
    "open": false
  },
  {
    "model": "Claude Haiku",
    "score": 23.21,
    "setting": "H · Historical progress",
    "open": false
  },
  {
    "model": "Claude Haiku",
    "score": 22.55,
    "setting": "T · Timing",
    "open": false
  },
  {
    "model": "Claude Haiku",
    "score": 22.93,
    "setting": "K · Matter composition",
    "open": false
  },
  {
    "model": "Claude Haiku",
    "score": 22.23,
    "setting": "B · Structured information",
    "open": false
  },
  {
    "model": "Claude Haiku",
    "score": 21.12,
    "setting": "C · Structured information with narratives",
    "open": false
  },
  {
    "model": "Qwen3-8B",
    "score": 35.23,
    "setting": "A · Opening characteristics",
    "open": true
  },
  {
    "model": "Qwen3-8B",
    "score": 25.1,
    "setting": "H · Historical progress",
    "open": true
  },
  {
    "model": "Qwen3-8B",
    "score": 26.46,
    "setting": "T · Timing",
    "open": true
  },
  {
    "model": "Qwen3-8B",
    "score": 26.23,
    "setting": "K · Matter composition",
    "open": true
  },
  {
    "model": "Qwen3-8B",
    "score": 26.66,
    "setting": "B · Structured information",
    "open": true
  },
  {
    "model": "Qwen3-8B",
    "score": 27.12,
    "setting": "C · Structured information with narratives",
    "open": true
  },
  {
    "model": "Qwen3-32B",
    "score": 36.03,
    "setting": "A · Opening characteristics",
    "open": true
  },
  {
    "model": "Qwen3-32B",
    "score": 24.58,
    "setting": "H · Historical progress",
    "open": true
  },
  {
    "model": "Qwen3-32B",
    "score": 24.28,
    "setting": "T · Timing",
    "open": true
  },
  {
    "model": "Qwen3-32B",
    "score": 25.15,
    "setting": "K · Matter composition",
    "open": true
  },
  {
    "model": "Qwen3-32B",
    "score": 24.26,
    "setting": "B · Structured information",
    "open": true
  },
  {
    "model": "Qwen3-32B",
    "score": 24.2,
    "setting": "C · Structured information with narratives",
    "open": true
  },
  {
    "model": "Gemma-3-27B",
    "score": 39.42,
    "setting": "A · Opening characteristics",
    "open": true
  },
  {
    "model": "Gemma-3-27B",
    "score": 30.63,
    "setting": "H · Historical progress",
    "open": true
  },
  {
    "model": "Gemma-3-27B",
    "score": 26.53,
    "setting": "T · Timing",
    "open": true
  },
  {
    "model": "Gemma-3-27B",
    "score": 30.35,
    "setting": "K · Matter composition",
    "open": true
  },
  {
    "model": "Gemma-3-27B",
    "score": 28.06,
    "setting": "B · Structured information",
    "open": true
  },
  {
    "model": "Gemma-3-27B",
    "score": 28.14,
    "setting": "C · Structured information with narratives",
    "open": true
  },
  {
    "model": "GPT-oss-20B",
    "score": 58.46,
    "setting": "A · Opening characteristics",
    "open": true
  },
  {
    "model": "GPT-oss-20B",
    "score": 45.9,
    "setting": "H · Historical progress",
    "open": true
  },
  {
    "model": "GPT-oss-20B",
    "score": 29.03,
    "setting": "T · Timing",
    "open": true
  },
  {
    "model": "GPT-oss-20B",
    "score": 55.93,
    "setting": "K · Matter composition",
    "open": true
  },
  {
    "model": "GPT-oss-20B",
    "score": 34.17,
    "setting": "B · Structured information",
    "open": true
  },
  {
    "model": "GPT-oss-20B",
    "score": 37.1,
    "setting": "C · Structured information with narratives",
    "open": true
  },
  {
    "model": "Llama-3.3-70B",
    "score": 66.43,
    "setting": "A · Opening characteristics",
    "open": true
  },
  {
    "model": "Llama-3.3-70B",
    "score": 25.59,
    "setting": "H · Historical progress",
    "open": true
  },
  {
    "model": "Llama-3.3-70B",
    "score": 21.95,
    "setting": "T · Timing",
    "open": true
  },
  {
    "model": "Llama-3.3-70B",
    "score": 26.5,
    "setting": "K · Matter composition",
    "open": true
  },
  {
    "model": "Llama-3.3-70B",
    "score": 24.09,
    "setting": "B · Structured information",
    "open": true
  },
  {
    "model": "Llama-3.3-70B",
    "score": 26.0,
    "setting": "C · Structured information with narratives",
    "open": true
  },
  {
    "model": "Mistral-7B (version unspecified)",
    "score": 350.93,
    "setting": "A · Opening characteristics",
    "open": true
  },
  {
    "model": "Mistral-7B (version unspecified)",
    "score": 139.9,
    "setting": "H · Historical progress",
    "open": true
  },
  {
    "model": "Mistral-7B (version unspecified)",
    "score": 118.33,
    "setting": "T · Timing",
    "open": true
  },
  {
    "model": "Mistral-7B (version unspecified)",
    "score": 121.81,
    "setting": "K · Matter composition",
    "open": true
  },
  {
    "model": "Mistral-7B (version unspecified)",
    "score": 140.61,
    "setting": "B · Structured information",
    "open": true
  },
  {
    "model": "Mistral-7B (version unspecified)",
    "score": 96.71,
    "setting": "C · Structured information with narratives",
    "open": true
  },
  {
    "model": "GLM Legal",
    "score": 29.91,
    "setting": "A · Opening characteristics"
  },
  {
    "model": "GLM Legal",
    "score": 26.71,
    "setting": "H · Historical progress"
  },
  {
    "model": "GLM Legal",
    "score": 23.06,
    "setting": "T · Timing"
  },
  {
    "model": "GLM Legal",
    "score": 25.04,
    "setting": "K · Matter composition"
  },
  {
    "model": "GLM Legal",
    "score": 22.01,
    "setting": "B · Structured information"
  },
  {
    "model": "GLM Legal",
    "score": 19.63,
    "setting": "C · Structured information with narratives"
  },
  {
    "model": "SaulLM-7B",
    "score": 30.93,
    "setting": "A · Opening characteristics"
  },
  {
    "model": "SaulLM-7B",
    "score": 30.93,
    "setting": "H · Historical progress"
  },
  {
    "model": "SaulLM-7B",
    "score": 31.75,
    "setting": "T · Timing"
  },
  {
    "model": "SaulLM-7B",
    "score": 31.14,
    "setting": "K · Matter composition"
  },
  {
    "model": "SaulLM-7B",
    "score": 31.6,
    "setting": "B · Structured information"
  },
  {
    "model": "SaulLM-7B",
    "score": 36.44,
    "setting": "C · Structured information with narratives"
  }
];
const board: Leaderboard = {
  "benchmark": "effort-bench",
  "url": "https://arxiv.org/pdf/2612.19590#page=5",
  "feed": "https://arxiv.org/pdf/2612.19590",
  "terms": "Published results from Liu et al., EFFORT-Bench, Table 1 and Appendix C. The reader checks the source digest before using the printed values.",
  "static": "paper",
  "aliases": {
    "Claude Haiku": "claude-haiku-5-5",
    "Gemini 3.1 FL": "gemini-3-1-flash-lite",
    "GLM Legal": "glm-5-3-flashx-legal"
  },
  "headline": "Table 1 reports mean pinball loss in hours for three quantiles under six information settings on the same 1,000 legal matters.",
  fetch() {
    return paperChartRows(this.feed, '651609186d4cbf68d4033d2f025327bf22f8057d77d01971ebc4bb5f7cbed106', rows);
  },
};
export default board;
