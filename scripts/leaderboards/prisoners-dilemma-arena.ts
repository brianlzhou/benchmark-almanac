// Prisoners Dilemma Arena on Kaggle Benchmarks (junesdata), read through Kaggle's public leaderboard endpoint.
// The board's "(Overall)" task is the headline score.
import type { Leaderboard } from './types.ts';
import { KAGGLE_TERMS, kaggleFeed, kaggleRows } from './kaggle-game-arena.ts';

const board: Leaderboard = {
  benchmark: 'prisoners-dilemma-arena',
  url: 'https://www.kaggle.com/benchmarks/junesdata/prisoners-dilemma-arena',
  feed: kaggleFeed('junesdata', 'prisoners-dilemma-arena'),
  terms: KAGGLE_TERMS,
  parts: {
    vsClaudeOpus5: "vs Claude Opus 5",
    vsClaudeHaiku45: "vs Claude Haiku 4.5",
    vsGemini31Pro: "vs Gemini 3.1 Pro",
    vsGemini37Flash: "vs Gemini 3.7 Flash",
    vsGpt6Astra: "vs GPT-6 Astra",
    vsGpt54Mini: "vs GPT-5.4 mini",
    vsGrok420Reasoning: "vs Grok 4.20 Reasoning",
    vsGrok420NonReasoning: "vs Grok 4.20 Non-Reasoning",
  },
  fetch: () => kaggleRows('junesdata', 'prisoners-dilemma-arena', "(Overall)", 1, {
    vsClaudeOpus5: { task: "Prisoner's Dilemma vs Claude Opus 5", scale: 1 },
    vsClaudeHaiku45: { task: "Prisoner's Dilemma vs Claude Haiku 4.5", scale: 1 },
    vsGemini31Pro: { task: "Prisoner's Dilemma vs Gemini 3.1 Pro", scale: 1 },
    vsGemini37Flash: { task: "Prisoner's Dilemma vs Gemini 3.7 Flash", scale: 1 },
    vsGpt6Astra: { task: "Prisoner's Dilemma vs GPT-6 Astra", scale: 1 },
    vsGpt54Mini: { task: "Prisoner's Dilemma vs GPT-5.4 mini", scale: 1 },
    vsGrok420Reasoning: { task: "Prisoner's Dilemma vs Grok 4.20 Reasoning", scale: 1 },
    vsGrok420NonReasoning: { task: "Prisoner's Dilemma vs Grok 4.20 Non-Reasoning", scale: 1 },
  }),
};

export default board;
