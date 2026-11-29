// Crafter evaluates open-ended reinforcement learning agents across 22 survival and crafting
// achievements under a 1M step interaction budget. The README reports "Score (%)" as geometric
// mean ± std (e.g. "19.4±1.6") and "Reward" ± std; we store Score's ± spread in metrics.std.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';

const url = 'https://github.com/danijar/crafter';
const feed = 'https://raw.githubusercontent.com/danijar/crafter/main/README.md';

const parsePm = (cell: string): [number, number | undefined] | null => {
  const m = cell.replace(/\s+/g, '').match(/^(-?\d+(?:\.\d+)?)(?:±(\d+(?:\.\d+)?))?$/);
  if (!m) return null;
  return [Number(m[1]), m[2] != null ? Number(m[2]) : undefined];
};

const board: Leaderboard = {
  benchmark: 'crafter',
  url,
  feed,
  terms: 'Danijar Hafner publishes the Crafter scoreboards in the public GitHub repository README.',
  stats: {
    reward: { name: 'Episode reward', unit: 'score', better: 'higher' },
  },
  async fetch() {
    const md = await (await fetch(feed)).text();
    const section = md.split('## Scoreboards')[1]?.split('## Baselines')[0];
    if (!section) throw new Error('Missing Crafter Scoreboards section');
    const rows: LeaderboardRow[] = [];
    let setting = '';
    for (const line of section.split('\n')) {
      const h = line.match(/^###\s+(.+)/);
      if (h) {
        setting = h[1].trim();
        continue;
      }
      if (!line.trim().startsWith('|')) continue;
      const cells = line.split('|').slice(1).map((c) => c.trim());
      if (cells.length < 3 || cells[0] === 'Algorithm' || /^:?-+:?$/.test(cells[0])) continue;
      const linkMatch = cells[0].match(/^\[([^\]]+)\]\((https?:\/\/[^)]+)\)$/);
      const model = (linkMatch ? linkMatch[1] : cells[0]).trim();
      const link = linkMatch ? linkMatch[2] : undefined;
      if (!model || /^(human|random)$/i.test(model)) continue;
      const scorePm = parsePm(cells[1]);
      if (!scorePm) continue;
      const rewardPm = parsePm(cells[2]);
      const metrics: Record<string, number> = {};
      if (scorePm[1] != null) metrics.std = scorePm[1];
      if (rewardPm) metrics.reward = rewardPm[0];
      rows.push({
        model,
        score: scorePm[0],
        ...(setting ? { setting } : {}),
        ...(link ? { link } : {}),
        ...(Object.keys(metrics).length ? { metrics } : {}),
      });
    }
    return checked(rows, 10);
  },
};

export default board;
