import type { Leaderboard, LeaderboardRow } from './types.ts';
import { verifyCardTable } from '../lib/boards/verified-card-table.ts';

// MoonshotAI Kimi-K2-Thinking card, Longform Writing row and Testing Details section 2.2.
// The board abbreviates Kimi K2 Thinking and the September 0905 release.
const rows: LeaderboardRow[] = [
  {"model": "K2 Thinking", "score": 73.8, "setting": "No tools, 32k completion limit"},
  {"model": "K2 0905", "score": 62.8, "setting": "No tools, 32k completion limit"},
];

const board: Leaderboard = {
  benchmark: "longform-writing",
  url: "https://huggingface.co/moonshotai/Kimi-K2-Thinking",
  feed: "https://huggingface.co/moonshotai/Kimi-K2-Thinking",
  terms: "Moonshot publishes the results and evaluation settings in its public Hugging Face model card.",
  static: "paper",
  headline: "Moonshot compares K2 Thinking and K2 0905 on longform writing without tools. It caps each completion at 32k tokens.",
  aliases: {"K2 Thinking": "kimi-k2-thinking", "K2 0905": "kimi-k2-sep-2025"},
  async fetch() {
    await verifyCardTable(board.feed, "Longform Writing", "Longform Writing was capped at a 32k completion-token budget", "fa74b73bf10dc2ea112b70cc352f74272ebd1ab2cc7e528adc7da650e3dd4eb4");
    return structuredClone(rows);
  },
};
export default board;
