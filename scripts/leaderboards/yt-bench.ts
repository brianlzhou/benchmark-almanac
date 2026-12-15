// yt-bench evaluates forward-only forecasting of YouTube video outperformance before upload across 243 videos.
// Reads the official public leaderboard table at hitfactorapp.com/benchmark.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { tables, num } from '../lib/html.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';

const URL = 'https://hitfactorapp.com/benchmark';

function parseLatency(s: string): number | undefined {
  const ms = s.trim().match(/^(\d+(?:\.\d+)?)ms$/i);
  if (ms) return Number(ms[1]) / 1000;
  const sec = s.trim().match(/^(\d+(?:\.\d+)?)s$/i);
  if (sec) return Number(sec[1]);
  return undefined;
}

const board: Leaderboard = {
  benchmark: 'yt-bench',
  url: URL,
  feed: URL,
  terms: 'Hitfactor publishes yt-bench under the MIT License and robots.txt allows /benchmark.',
  stats: {
    ties05: { name: 'Ties-0.5 accuracy', unit: '%', better: 'higher' },
    hit3x: { name: '3x breakout hit rate', unit: '%', better: 'higher' },
    hit5x: { name: '5x breakout hit rate', unit: '%', better: 'higher' },
    flops: { name: 'Flop rate', unit: '%', better: 'lower' },
    latency: { name: 'Latency', unit: 'seconds', better: 'lower' },
  },
  chart: {
    title: 'Accuracy versus latency',
    x: { key: 'latency', label: 'Latency', unit: 's', better: 'lower' },
    y: { key: 'score', label: 'Accuracy', unit: '%', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchText(URL);
    const table = tables(html).find(
      (t) => t[0]?.[1]?.text === 'System' && t[0]?.[2]?.text === 'Tier' && t[0]?.[3]?.text === 'Accuracy',
    );
    if (!table || table.length < 15) throw new Error('Missing yt-bench leaderboard table');

    const rows: LeaderboardRow[] = table.slice(1).map((c) => {
      const rawName = c[1]?.text;
      const tier = c[2]?.text;
      const accCell = c[3]?.text ?? '';
      const accMatch = accCell.match(/(\d+(?:\.\d+)?)%\s*\[\s*(\d+(?:\.\d+)?)%\s*,\s*(\d+(?:\.\d+)?)%\s*\]/);
      const score = accMatch ? Number(accMatch[1]) : num(accCell);
      const low = accMatch ? Number(accMatch[2]) : undefined;
      const high = accMatch ? Number(accMatch[3]) : undefined;
      const ties05 = num(c[4]?.text);
      const breakout = (c[5]?.text ?? '').match(/(\d+(?:\.\d+)?)%\s*\/\s*(\d+(?:\.\d+)?)%/);
      const flops = num(c[6]?.text);
      const latency = c[7] ? parseLatency(c[7].text) : undefined;
      if (!rawName || !tier || score === undefined) {
        throw new Error(`Invalid yt-bench row: ${c.map((x) => x.text).join(' | ')}`);
      }
      const model = rawName.replace(/\s*\(Context\)\s*$/i, '').trim();
      const metrics: Record<string, number> = {};
      if (ties05 !== undefined) metrics.ties05 = ties05;
      if (breakout) {
        metrics.hit3x = Number(breakout[1]);
        metrics.hit5x = Number(breakout[2]);
      }
      if (flops !== undefined) metrics.flops = flops;
      if (latency !== undefined) metrics.latency = latency;
      return {
        model,
        score,
        low,
        high,
        setting: tier,
        metrics,
      };
    });
    return checked(rows, 15);
  },
};

export default board;
