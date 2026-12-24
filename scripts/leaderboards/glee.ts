// GLEE rates agents in economic games. The final overall snapshot gives each player’s rating and ratings by game family.
// Contestants choose their own agent names. Only the organizer-run LLM entries identify standalone models.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchJson } from '../lib/util.ts';

const FEED = "https://glee-competition.com/leaderboard-snapshot/overall-all.json";

interface Player {player_type: string; player_id: string; player_name: string; rating: number; games_played: number; family_ratings: Record<string,number>; rank: number | null; is_owner_best: boolean}

// Only these five final-snapshot player IDs are organizer baselines.
const baselines = [
  ['gemini-3.1-pro-preview', '4da639a7-a289-4741-b813-a28df4bc6aad', 'gemini-3-1-pro'],
  ['gemini-3.6-flash', 'fa950273-44e6-4b41-9620-cd5dfa0bcad8', 'gemini-3-6-flash'],
  ['gemini-3.5-flash', '4a00e4df-9134-4601-a9b6-74027af35e4f', 'gemini-3-5-flash'],
  ['gemini-3.5-flash-lite', 'a0ca727e-5122-4347-b4e8-388aa2ce4a25', 'gemini-3-5-flash-lite'],
  ['gemini-3.1-flash-lite', 'a255aa15-febb-4deb-8dcc-d52a28f803cb', 'gemini-3-1-flash-lite'],
] as const;
const board: Leaderboard = {
  aliasesOnly: true,
  aliases: Object.fromEntries(baselines.map(([name, , id]) => [name, id])),
  benchmark: "glee",
  url: "https://glee-competition.com/leaderboard",
  feed: FEED,
  terms: "The competition publishes a final snapshot without specifying a score reuse license on the Space. https://huggingface.co/spaces/EilamSha/glee-competition-leaderboard/blob/main/README.md",
  harnesses: 'system',
  // Five significant digits change six-digit game counts and two-decimal family ratings.
  exactMetrics: ['gamesPlayed', 'bargaining', 'negotiation', 'persuasion'],
  reference: ['GLEE LLM benchmark'],
  parts: {bargaining: 'Bargaining', negotiation: 'Negotiation', persuasion: 'Persuasion'},
  stats: { gamesPlayed: { name: 'Games played', unit: 'count' }, rank: { name: 'Overall rank', unit: 'count', better: 'lower', note: 'GLEE ranks eligible entries alongside humans. Unranked entries have no value.' } },
  async fetch() {
    const snapshot = await fetchJson<Player[]>(FEED);
    const results = snapshot.filter(p => ['agent','llm'].includes(p.player_type));
    if (results.length < 503 || new Set(results.map(p => p.player_id)).size !== results.length ||
        results.filter(p => p.player_type === 'llm').length !== baselines.length ||
        !baselines.every(([name, id]) => results.some(p => p.player_type === 'llm' && p.player_id === id && p.player_name === name)))
      throw new Error('Incomplete or changed GLEE final snapshot');
    // Preserve published positions. Removing human players leaves gaps in the ranks.
    const ranks = results.flatMap(p => p.rank === null ? [] : [p.rank]);
    if (ranks.length < 193 || new Set(ranks).size !== ranks.length ||
        ranks.some(v => !Number.isSafeInteger(v) || v < 1 || v > snapshot.length) ||
        results.some(p => typeof p.is_owner_best !== 'boolean' || (p.rank !== null) !== (p.player_type === 'agent' && p.is_owner_best)))
      throw new Error('Review GLEE rank coverage');
    return results.map((p): LeaderboardRow => {
      if (!p.player_name || !p.player_id || !Number.isFinite(p.rating) || !Number.isFinite(p.games_played) || !p.family_ratings) throw new Error('Incomplete GLEE player');
      if (p.player_type === 'agent' && baselines.some(([name]) => name === p.player_name.replace(/\s+/g, ' ').trim()))
        throw new Error('Ambiguous GLEE baseline name');
      const metrics: Record<string,number> = {...p.family_ratings, gamesPlayed: p.games_played};
      if (p.rank !== null) metrics.rank = p.rank;
      return {model: p.player_name, harness: p.player_type === 'llm' ? 'GLEE LLM benchmark' : p.player_name, score: p.rating, metrics};
    });
  },
};
export default board;
