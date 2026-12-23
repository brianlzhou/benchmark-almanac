// Table 2, page 14, Macro-F1.
// Published paper SHA-256 b61174bfca1b31e1bde900cbdd35cc7292e3a0a12aa79e929edfffe8cc5f33d3.
import type { Leaderboard, LeaderboardRow } from './types.ts';

const rows: LeaderboardRow[] = [
  {"model": "TF-IDF + Random Forest", "score": 0.4194},
  {"model": "TF-IDF + SVM", "score": 0.4958},
  {"model": "word2vec + SVM", "score": 0.463},
  {"model": "BiLSTM", "score": 0.5257},
  {"model": "Qwen2.5-7B + ICL", "score": 0.6417},
  {"model": "Mistral-7B + LoRA", "score": 0.642},
  {"model": "Mistral-7B + LoRA Ensemble", "score": 0.6692},
  {"model": "DeBERTa-v3-large + FT", "score": 0.7148},
  {"model": "DeBERTa-v3-large + FT Ensemble", "score": 0.7304},
  {"model": "Stacking Meta-LR", "score": 0.7411},
];

const board: Leaderboard = {
  benchmark: "medbiasbench",
  url: "https://arxiv.org/abs/2612.32087",
  feed: "https://arxiv.org/pdf/2612.32087",
  static: "paper",
  terms: "The authors publish the aggregate results in the benchmark paper.",
  async fetch() { return rows.map(row => ({ ...row })); },
};
export default board;
