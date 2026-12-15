import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchJson } from '../lib/util.ts';
import { guardSnapshot } from '../lib/boards/lb-w3-webb-utils.ts';

const URL = 'https://videoautoarena.github.io/';
const FEED = 'https://videoautoarena.github.io/website/data/videoautoarena.json';

interface VideoAutoArenaEntry {
  Models: string;
  Size?: string;
  ELO: number;
  'Win Rates'?: number;
  '(8s, 15s]'?: number;
  '(15s, 60s]'?: number;
  '(180s, 600s]'?: number;
  '(900s, 3600s]'?: number;
  frames?: number;
}

const board: Leaderboard = {
  benchmark: 'videoautoarena',
  url: URL,
  feed: FEED,
  terms: 'The benchmark authors publish this public JSON leaderboard on GitHub Pages under their repository and site terms.',
  aliases: {
    'Qwen2-VL-72B': 'qwen2-vl-72b-instruct',
  },
  parts: {
    dur_8_15s: { name: '8s to 15s', group: 'Duration' },
    dur_15_60s: { name: '15s to 60s', group: 'Duration' },
    dur_180_600s: { name: '180s to 600s', group: 'Duration' },
    dur_900_3600s: { name: '900s to 3600s', group: 'Duration' },
  },
  stats: {
    win_rate: { name: 'Win Rate', unit: '%', better: 'higher' },
  },
  async fetch() {
    const data = await fetchJson<VideoAutoArenaEntry[]>(FEED);
    const rows: LeaderboardRow[] = [];

    for (const r of data) {
      if (!r.Models || typeof r.ELO !== 'number') continue;
      let name = r.Models.trim();
      const size = (r.Size ?? '').trim();
      if (size && size !== '-' && !/×|x/i.test(size) && !name.includes(size)) {
        name = `${name}-${size}`;
      }

      const metrics: Record<string, number> = {};
      if (typeof r['Win Rates'] === 'number') metrics.win_rate = r['Win Rates'];
      if (typeof r['(8s, 15s]'] === 'number') metrics.dur_8_15s = r['(8s, 15s]'];
      if (typeof r['(15s, 60s]'] === 'number') metrics.dur_15_60s = r['(15s, 60s]'];
      if (typeof r['(180s, 600s]'] === 'number') metrics.dur_180_600s = r['(180s, 600s]'];
      if (typeof r['(900s, 3600s]'] === 'number') metrics.dur_900_3600s = r['(900s, 3600s]'];

      const row: LeaderboardRow = {
        model: guardSnapshot(name),
        score: r.ELO,
        metrics,
      };
      if (typeof r.frames === 'number') row.setting = `${r.frames} frames`;
      rows.push(row);
    }
    if (!rows.length) throw new Error('No VideoAutoArena rows parsed');
    return rows;
  },
};

export default board;
