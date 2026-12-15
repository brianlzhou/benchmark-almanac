import type { BoardStat, Leaderboard } from './types.ts';
import { guardAmbiguousModel } from '../lib/boards/lb-sa-html-util.ts';
import { distinct, readmeRows, value } from '../lib/boards/w50-project-tables.ts';

const feed = 'https://raw.githubusercontent.com/FreedomIntelligence/MLLM-Bench/HEAD/README.md';
const levels = ['Perception', 'Understanding', 'Applying', 'Analyzing', 'Evaluation', 'Creation'];
const sizes = [70, 110, 60, 100, 40, 40];
const outcomes = ['Wins', 'Ties', 'Losses'];
const stats: Record<string, BoardStat> = { rank: { name: 'Published rank', unit: 'count', better: 'lower' } };
for (const level of levels) {
  for (const outcome of outcomes) {
    stats[level.toLowerCase() + outcome] = {
      name: level + ' ' + outcome.toLowerCase(), unit: 'count',
      better: outcome === 'Wins' ? 'higher' : outcome === 'Losses' ? 'lower' : undefined,
    };
  }
}

const board: Leaderboard = {
  benchmark: 'mllm-bench',
  url: 'https://github.com/FreedomIntelligence/MLLM-Bench#leaderboard',
  feed,
  terms: 'The MLLM-Bench authors publish voting results in their public GitHub README.',
  headline: 'The v3 leaderboard reports the win rate against LLaVA-v1.5-13B, shown here as a percentage.',
  stats,
  async fetch() {
    const rows = await readmeRows(feed, ['2311.13951', 'V3 data', '## Leaderboard', '*win/tie/lose*'],
      ['Rank', 'Models', ...levels, 'Win Rates over LLaVA-v1.5-13B'], 22,
      /^## 🌈 Update\s+\* \*\*\[2024\.4\.27\]\*\* V3 data/m);
    return distinct(rows.map(([rank, name, ...cells]) => {
      const medals: Record<string, number> = { '🏅': 1, '🥈': 2, '🥉': 3 };
      const metrics: Record<string, number> = { rank: medals[rank.replace(/\uFE0F/g, '')] ?? value(rank, 1, rows.length) };
      levels.forEach((level, i) => {
        const triple = cells[i].split('/');
        if (triple.length !== 3 || triple.some(c => !/^\d+$/.test(c)) ||
            triple.reduce((sum, c) => sum + Number(c), 0) !== sizes[i]) throw new Error('MLLM-Bench level changed: ' + level);
        outcomes.forEach((outcome, j) => { metrics[level.toLowerCase() + outcome] = Number(triple[j]); });
      });
      // Preserve the authors' rounded win rate. The counts are secondary fields.
      const score = Number((value(cells[6], 0, 1) * 100).toFixed(8));
      const wins = levels.reduce((n, level) => n + metrics[level.toLowerCase() + 'Wins'], 0);
      const total = sizes.reduce((n, size) => n + size, 0);
      if (Math.abs(score - wins * 100 / total) > 0.500001) throw new Error('MLLM-Bench rate disagrees with win counts');
      return { model: guardAmbiguousModel(name), setting: 'v3 voting vs LLaVA-v1.5-13B', score, metrics };
    }));
  },
};
export default board;
