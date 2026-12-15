// Foaster Werewolf Benchmark: 8-player social deduction Elo leaderboard from werewolf.foaster.ai.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { jsLiteral } from '../lib/html.ts';
import { guardModelSnapshot } from '../lib/boards/lb-w2-news-snapshot.ts';

const URL = 'https://werewolf.foaster.ai/';

interface WerewolfItem {
  model: string;
  org?: string;
  Elo: number;
  EloW?: number;
  EloV?: number;
  matches?: number;
  win?: number;
}

const board: Leaderboard = {
  benchmark: 'werewolf-bench-foaster',
  url: URL,
  feed: URL,
  terms: 'Foaster publishes this public Werewolf benchmark leaderboard page with no robots.txt restrictions. Their site terms apply.',
  parts: {
    wolf: { name: 'Werewolf role', unit: 'elo', note: 'Elo rating when playing as a werewolf.' },
    villager: { name: 'Villager role', unit: 'elo', note: 'Elo rating when playing as a villager.' },
  },
  stats: {
    winRate: { name: 'Win rate', unit: '%', better: 'higher' },
  },

  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchText(URL);
    const marker = 'const DATA = [';
    const at = html.indexOf(marker);
    if (at < 0) throw new Error('Foaster Werewolf DATA array not found in page');
    const items = jsLiteral<WerewolfItem[]>(html, at + marker.length - 1);

    const rows: LeaderboardRow[] = [];
    for (const item of items) {
      if (!item.model || typeof item.Elo !== 'number' || !Number.isFinite(item.Elo)) continue;
      const metrics: Record<string, number> = {};
      if (typeof item.EloW === 'number' && Number.isFinite(item.EloW)) metrics.wolf = item.EloW;
      if (typeof item.EloV === 'number' && Number.isFinite(item.EloV)) metrics.villager = item.EloV;
      if (typeof item.win === 'number' && Number.isFinite(item.win)) metrics.winRate = item.win;

      rows.push({
        model: guardModelSnapshot(item.model),
        score: item.Elo,
        ...(typeof item.matches === 'number' && item.matches > 0 ? { trials: Math.round(item.matches) } : {}),
        ...(Object.keys(metrics).length ? { metrics } : {}),
      });
    }
    return rows;
  },
};

export default board;
