// AIIDE 2018. Read the same resultsSummary matrix as the archive's three tables.
// The separate per-game log includes entries absent from the final standings.
import type { BoardPart, BoardStat, Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { jsonAfter } from '../lib/html.ts';

const PAGE = 'https://davechurchill.ca/starcraft/aiide/results/2018/';
const FEED = PAGE + 'results/results_summary_json.js';
type Split = { Wins: number; Games: number };
type Entry = Split & {
  BotName: string; Race: string; Rank: number; Score: string;
  Losses: number; ELO: number; AvgTime: number; Hour: number; Crash: number; Timeout: number;
  resultPairs: (Split & { Opponent: string })[];
  mapResults: (Split & { Map: string })[];
};

const board: Leaderboard = {
  benchmark: 'aiide-starcraft-ai-competition',
  url: PAGE,
  feed: FEED,
  static: 'paper',
  terms: 'Dave Churchill publishes the public 2018 AIIDE StarCraft competition archive. Credit the organizers for the final standings and game counts.',
  headline: 'The leaderboard reports win percentage across counted games. Each map and opponent score expresses the published wins over games as a percentage.',
  async fetch(): Promise<LeaderboardRow[]> {
    const src = await fetchText(FEED);
    const entries = jsonAfter<Entry[]>(src, 'var resultsSummary =');
    const maps = jsonAfter<string[]>(src, 'var maps =');
    const date = src.match(/lastUpdateTime\s*=\s*'(\d{4}-\d{2}-\d{2})/)?.[1];
    const bots = entries.map(b => b.BotName);
    if (date !== '2018-12-08' || entries.length !== 25 || new Set(bots).size !== 25 ||
        maps.length !== 10 || new Set(maps).size !== 10 ||
        [...bots, ...maps].some(n => !/^[A-Za-z0-9]+$/.test(n))) {
      throw new Error('AIIDE 2018 edition or entry list changed');
    }
    const parts: Record<string, BoardPart> = {};
    const stats: Record<string, BoardStat> = {
      elo: { name: 'Tournament Elo', unit: 'elo', better: 'higher' },
      games: { name: 'Games played', unit: 'count' },
      wins: { name: 'Wins', unit: 'count', better: 'higher' },
      losses: { name: 'Losses', unit: 'count', better: 'lower' },
      crashes: { name: 'Crashes', unit: 'count', better: 'lower' },
      timeouts: { name: 'Frame timeouts', unit: 'count', better: 'lower' },
      avgFrames: { name: 'Average game length in frames', unit: 'count', note: 'The archive converts frames to game time at 24 frames per second.' },
      gameTimeLimit: { name: 'Games at the time limit', unit: 'count', note: 'The tournament lists this count separately from frame timeouts.' },
    };
    const count = (x: number) => Number.isSafeInteger(x) && x >= 0;
    const rows = entries.map((b, rank) => {
      const score = Number(b.Score);
      if (b.Rank !== rank || !b.Race?.trim() || !/^\d+\.\d{2}$/.test(b.Score) ||
          ![b.Games, b.Losses, b.Wins, b.ELO, b.Crash, b.Timeout, b.AvgTime, b.Hour].every(count) ||
          b.Wins + b.Losses !== b.Games || !b.Games || !b.AvgTime ||
          Math.abs(score - 100 * b.Wins / b.Games) > 0.005001) throw new Error('AIIDE 2018 standings changed');
      const metrics: Record<string, number> = {
        elo: b.ELO, games: b.Games, wins: b.Wins, losses: b.Losses, crashes: b.Crash,
        timeouts: b.Timeout, avgFrames: b.AvgTime, gameTimeLimit: b.Hour,
      };
      function split(group: 'Map' | 'Opponent', labels: string[], values: Split[]) {
        if (values.length !== labels.length) throw new Error('Missing AIIDE 2018 split');
        let games = 0, wins = 0;
        for (const [i, v] of values.entries()) {
          const name = labels[i];
          if (!count(v.Games) || !count(v.Wins) || v.Wins > v.Games) throw new Error('Bad AIIDE 2018 totals');
          if (group === 'Opponent') {
            const mirror = entries[i].resultPairs[rank];
            if (b.resultPairs[i].Opponent !== name || mirror.Opponent !== b.BotName ||
                mirror.Games !== v.Games || mirror.Wins + v.Wins !== v.Games) throw new Error('AIIDE 2018 head-to-head mismatch');
            if (rank === i) {
              if (v.Games) throw new Error('Unexpected AIIDE 2018 self-play');
              continue;
            }
          } else if (b.mapResults[i].Map !== name) throw new Error('AIIDE 2018 maps changed');
          if (!v.Games) throw new Error('Empty AIIDE 2018 split');
          const key = (group === 'Map' ? 'map' : 'vs') + name;
          const label = (group === 'Map' ? 'on ' : 'against ') + name;
          parts[key] = { name, group, unit: '%', better: 'higher', note: 'Win percentage ' + label + '.' };
          stats[key + 'Wins'] = { name: 'Wins ' + label, unit: 'count' };
          stats[key + 'Games'] = { name: 'Games ' + label, unit: 'count' };
          metrics[key] = 100 * v.Wins / v.Games;
          metrics[key + 'Wins'] = v.Wins;
          metrics[key + 'Games'] = v.Games;
          games += v.Games;
          wins += v.Wins;
        }
        if (games !== b.Games || wins !== b.Wins) throw new Error('AIIDE 2018 split totals disagree');
      }
      split('Map', maps, b.mapResults);
      split('Opponent', bots, b.resultPairs);
      return { model: b.BotName, setting: b.Race, score, metrics, date };
    });
    if (rows.reduce((n, r) => n + r.metrics.wins, 0) !== 29622) throw new Error('AIIDE 2018 game count changed');
    board.parts = parts;
    board.stats = stats;
    return rows;
  },
};
export default board;
