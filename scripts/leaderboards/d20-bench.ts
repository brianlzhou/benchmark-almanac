// D20 Bench (John Polacek): 5E RPG game-master benchmark (suite bench-v1, 15 playthroughs + 144 ruling tests).
// Reads scored model cards from d20bench.com/models (AGPL-3.0 repo; robots.txt has no Disallow rules).
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { text } from '../lib/html.ts';

const URL = 'https://d20bench.com/models';

const board: Leaderboard = {
  benchmark: 'd20-bench',
  url: URL,
  feed: URL,
  terms: 'D20 Bench publishes suite bench-v1 model scorecards publicly (AGPL-3.0 repository) and robots.txt has no Disallow rules.',
  costPer: 'task',
  parts: {
    playthroughs: { name: 'Playthroughs', group: 'Suite part', unit: '%', note: 'Share of 15 playthrough runs passed.' },
    rulings: { name: 'Rulings', group: 'Suite part', unit: '%', note: 'Share of 144 ruling tests passed.' },
  },
  stats: {
    medianLatency: { name: 'Median latency', unit: 'seconds', better: 'lower' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchText(URL);
    const chunks = html.split(/(?=<header\b[^>]*>|<li class="b-card")/);
    const seen = new Set<string>();
    const rows: LeaderboardRow[] = [];
    for (const chunk of chunks) {
      const hm = chunk.match(/href="\/models\/([a-z0-9._-]+)"[^>]*>(?:<span[^>]*><\/span>)?([^<]+)<\/a><\/h3>/i);
      if (!hm) continue;
      const slug = hm[1];
      const model = text(hm[2]);
      if (!model || seen.has(slug) || /Not run yet/i.test(chunk)) continue;
      const gm = chunk.match(/b-seal[^>]*>(\d+(?:\.\d+)?)<\/span>\s*GM Intelligence/i);
      if (!gm) continue;
      const score = Number(gm[1]);
      if (!Number.isFinite(score)) continue;
      seen.add(slug);
      const plain = text(chunk);
      const metrics: Record<string, number> = {};
      const play = plain.match(/(\d+)\s+of\s+(\d+)\s+playthrough/i);
      if (play && Number(play[2]) > 0) metrics.playthroughs = Number(((Number(play[1]) / Number(play[2])) * 100).toFixed(2));
      const rul = plain.match(/(\d+)\s+of\s+(\d+)\s+ruling/i);
      if (rul && Number(rul[2]) > 0) metrics.rulings = Number(((Number(rul[1]) / Number(rul[2])) * 100).toFixed(2));
      const lat = plain.match(/(\d+(?:\.\d+)?)\s*s\s+median/i);
      if (lat) metrics.medianLatency = Number(lat[1]);
      const cents = plain.match(/(\d+(?:\.\d+)?)\s*¢\s*\/\s*task/i);
      const dollars = plain.match(/\$(\d+(?:\.\d+)?)\s*\/\s*task/i);
      const cost = cents ? Number((Number(cents[1]) / 100).toFixed(4)) : dollars ? Number(dollars[1]) : undefined;
      rows.push({
        model,
        score,
        setting: 'medium',
        link: `https://d20bench.com/models/${slug}`,
        ...(cost !== undefined && Number.isFinite(cost) ? { cost } : {}),
        ...(Object.keys(metrics).length ? { metrics } : {}),
      });
    }
    if (rows.length < 5) throw new Error(`D20 Bench returned only ${rows.length} scored rows`);
    return rows;
  },
};

export default board;
