// RotomArena reports Bradley-Terry ratings on an anchored Elo scale for Generation 9 singles (archived under
// /leaderboard/gen9ou-own-teams/). The HTML standings distinguish ranked entrants from an unranked baseline.
import type { Leaderboard } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { tables, text } from '../lib/html.ts';
import { rotomS4 } from '../lib/boards/rotom-s4.ts';

const feed = "https://rotomarena.org/leaderboard/gen9ou-own-teams/";
const board: Leaderboard = {
  benchmark: 'rotom-gen9-bench',
  url: feed,
  feed,
  terms: "The robots file publishes content signals. RotomArena dedicates its ratings and match data to CC0. Smogon teams and Pokémon assets have separate rights. https://rotomarena.org/credits/",
  stats: {
    wins: { name: 'Wins', unit: 'count', better: 'higher' },
    losses: { name: 'Losses', unit: 'count', better: 'lower' },
    winRate: { name: 'Win rate', unit: '%', better: 'higher' },
    fallbackRate: { name: 'Fallback rate', unit: '%', better: 'lower' },
    tokensPerTurn: { name: 'Tokens per turn', unit: 'tokens' },
  },
  chart: {
    title: 'Rating against cost per game',
    note: 'Anchored Elo rating against cost per game, matching Figure 2 and its Pareto frontier on the Rotom Gen 9 Bench leaderboard.',
    x: { key: 'cost', label: 'Cost per game', unit: '$', better: 'lower', log: true },
    y: { key: 'score', label: 'Rating', unit: 'elo', better: 'higher' },
  },
  async fetch() {
    const page = await fetchText(feed);
    const flags = Array.from(page.matchAll(/<tr\b([^>]*\bdata-ranked="[^"]*"[^>]*)>/g), m => m[1]);
    return rotomS4(text(page), tables(page), flags);
  },
};
export default board;
