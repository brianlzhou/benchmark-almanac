// SWE-Arena: crowdsourced software engineering arena evaluating models via pairwise human comparisons.
// Reads the official model_arena.json dataset hosted on Hugging Face backing swebencharena.com.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchJson } from '../lib/util.ts';
import { checkedRows, guardFrontierSnapshot } from '../lib/boards/lb-w4-webb-snapshot.ts';

const PAGE = 'https://swebencharena.com/';
const FEED = 'https://huggingface.co/datasets/SWE-Arena/leaderboard_data/resolve/main/model_arena.json';

interface Entry {
  Model: string;
  'Elo Score': number;
  'Win Rate'?: number | null;
  'Conversation Efficiency Index'?: number | null;
  'PageRank Score'?: number | null;
}

const isNum = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v);

const board: Leaderboard = {
  benchmark: 'swe-arena',
  url: PAGE,
  feed: FEED,
  terms: 'Published publicly on Hugging Face by SWE-Arena with swebencharena.com robots.txt allowing all paths.',
  aliases: {
    'Mixtral 8x22B Instruct': 'mixtral-8x22b',
  },
  stats: {
    winRate: { name: 'Win rate', unit: '%', better: 'higher', note: 'Pairwise battle win rate in SWE-Model-Arena.' },
    cei: { name: 'Conversation Efficiency Index', unit: 'score', better: 'higher' },
    pageRank: { name: 'PageRank Score', unit: 'score', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const items = await fetchJson<Entry[]>(FEED);
    if (!Array.isArray(items)) throw new Error('SWE-Arena model_arena.json array missing');

    const rows: LeaderboardRow[] = [];
    for (const r of items) {
      if (!r.Model || !isNum(r['Elo Score'])) continue;
      const metrics: Record<string, number> = {};
      if (isNum(r['Win Rate'])) metrics.winRate = r['Win Rate'] * 100;
      if (isNum(r['Conversation Efficiency Index'])) metrics.cei = r['Conversation Efficiency Index'];
      if (isNum(r['PageRank Score'])) metrics.pageRank = r['PageRank Score'];

      rows.push({
        model: guardFrontierSnapshot(r.Model),
        score: r['Elo Score'],
        metrics: Object.keys(metrics).length ? metrics : undefined,
      });
    }
    return checkedRows(rows, 15, 'SWE-Arena');
  },
};

export default board;
