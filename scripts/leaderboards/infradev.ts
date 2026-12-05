import type { Leaderboard } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { mdTables, ghRaw } from './big-bench-extra-hard.ts';
const feed = ghRaw('Tencent-Hunyuan/InfraDev', 'docs/LEADERBOARD.md');
const board: Leaderboard = {
  benchmark: 'infradev', url: 'https://tencent-hunyuan.github.io/InfraDev/', feed,
  terms: 'Official public results from the Apache-2.0 InfraDev repository, credited to Tencent Hy.',
  stats: { passed: { name: 'Tests passed', unit: '%', better: 'higher' } },
  aliases: { 'HY4 preview': 'tencent-hy4-preview' },
  async fetch() {
    const t = mdTables(await fetchText(feed)).find(t => t.head.includes('% Resolved'));
    if (!t) throw new Error('InfraDev results missing');
    return t.rows.map(r => {
      const score = Number.parseFloat(r[2]), passed = Number.parseFloat(r[3]);
      if (!Number.isFinite(score) || !Number.isFinite(passed)) throw new Error('Invalid InfraDev score');
      return { model: r[0], harness: r[1], score, cost: Number(r[4].replace('$', '')), tokens: Number.parseFloat(r[6]) * 1e6, metrics: { passed } };
    });
  },
};
export default board;
