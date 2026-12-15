// Ego2Act tests whether generated first-person videos complete a physical task plausibly.
// The project leaderboard reports the average per-video geometric mean of Task and Physics.
// The headline uses Ego2ActJudge on all cases. Human ratings cover a separate 25-case panel.
import type { Leaderboard } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { tables } from '../lib/html.ts';
import { grid, checked } from '../lib/boards/arxiv-span-tables.ts';

const feed = 'https://ego2act.github.io/';
const parts = { humanTask:'Human Task', humanPhysics:'Human Physics', humanFinal:'Human Final',
  task:'Ego2ActJudge Task', physics:'Ego2ActJudge Physics' };
const board: Leaderboard = {
  benchmark:'ego2act', url:feed, feed, parts, terms:'The benchmark data use CC BY 4.0. https://creativecommons.org/licenses/by/4.0/',
  aliases: { 'Grok-1.5':'grok-imagine-video-1-5', 'Seedance-2.0':'dreamina-seedance-2-0','Cosmos-3 Nano':'cosmos3-nano' },
  async fetch() {
    const table = tables(await fetchText(feed)).map(grid).find(t => t[0].includes('Ego2ActJudge (Full cases)'));
    if (!table?.[0].includes('Human raters (25-case panel)') || table[1].join('|') !== 'Task|Physics|Final|Task|Physics|Final') throw Error('Missing generator leaderboard columns');
    const rows = table.slice(2).filter(r => !r[0].startsWith('Human (')).map(([model,...cells]) => {
      if (cells.length !== 6) throw Error('Invalid scores for ' + model);
      const isNA = (v: string) => /^n\/?a$/i.test(v.trim()) || v.trim() === '-' || v.trim() === '—';
      const judge = cells.slice(3).map(v => (v && !isNA(v) ? Number(v) : NaN));
      if (judge.some(v => !Number.isFinite(v))) throw Error('Invalid scores for ' + model);
      const metrics: Record<string, number> = { task: judge[0], physics: judge[1] };
      const humanKeys = ['humanTask', 'humanPhysics', 'humanFinal'] as const;
      for (let i = 0; i < 3; i++) {
        if (isNA(cells[i])) continue;
        const val = Number(cells[i]);
        if (!Number.isFinite(val)) throw Error('Invalid scores for ' + model);
        metrics[humanKeys[i]] = val;
      }
      return { model, score: judge[2], metrics, trials: 3 };
    });
    return checked(rows, 6);
  },
};
export default board;
