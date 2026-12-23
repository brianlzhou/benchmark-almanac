// Table 1, page 4, All AI generations.
// Published paper SHA-256 a4e0d480a65fc344916c895554917ead27cf46535065988f930bc67d3ce45d58.
import type { Leaderboard, LeaderboardRow } from './types.ts';

const rows: LeaderboardRow[] = [
  {"model": "Desklib Academic", "score": 64.0},
  {"model": "Desklib General", "score": 50.1},
  {"model": "DeBERTa-ConPara", "score": 45.6},
  {"model": "MAGE Longformer", "score": 22.7},
  {"model": "RADAR", "score": 14.0},
  {"model": "HC3 RoBERTa", "score": 3.8},
  {"model": "OpenAI RoBERTa", "score": 2.5},
  {"model": "PAWN++", "score": 11.4},
  {"model": "BiScope", "score": 6.7},
  {"model": "MPU", "score": 11.0},
  {"model": "T5Sentinel", "score": 31.4},
  {"model": "LLM-DetectAIve", "score": 72.5},
  {"model": "LLMDet", "score": 1.6},
  {"model": "RepreGuard", "score": 41.6},
  {"model": "MoSEs (LR)", "score": 4.1},
  {"model": "Fast-DetectGPT", "score": 11.2},
  {"model": "Binoculars", "score": 11.3},
  {"model": "Log-Likelihood", "score": 1.5},
  {"model": "Log-Rank", "score": 1.4},
  {"model": "DetectLLM-LRR", "score": 1.5},
  {"model": "Entropy", "score": 17.4},
  {"model": "Rank", "score": 2.0},
  {"model": "Lastde++", "score": 10.3},
  {"model": "GECScore", "score": 40.3},
  {"model": "Revise-Detect", "score": 34.6},
  {"model": "ZipPy", "score": 5.1},
  {"model": "PHD", "score": 1.0},
];

const board: Leaderboard = {
  benchmark: "scidet-bench",
  url: "https://arxiv.org/abs/2612.35160",
  feed: "https://arxiv.org/pdf/2612.35160",
  static: "paper",
  terms: "The authors publish the aggregate results in the benchmark paper.",
  headline: "Recall on all 31,997 generated passages at a 5% false positive rate on human text.",
  async fetch() { return rows.map(row => ({ ...row })); },
};
export default board;
