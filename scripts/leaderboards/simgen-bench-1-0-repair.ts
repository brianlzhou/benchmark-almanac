import type { Leaderboard, BoardPart } from './types.ts';
import { bounded, count, efforts, feed, interval, models, pct, rate, simgen, terms } from '../lib/boards/simgen.ts';

const episodes = ['MT-01', 'MT-02', 'MT-03', 'MT-04', 'MT-05', 'MT-09', 'MT-10', 'LAD-01', 'LAD-02', 'LAD-03', 'LAD-04', 'LAD-05', 'LAD-06'];
const parts: Record<string, BoardPart> = {
  mtPassed: { name: 'Multi-request turns passed', group: 'Sequence type', unit: 'score', note: 'The seven sequences include 23 turns.' },
  ladPassed: { name: 'Mechanism ladder turns passed', group: 'Sequence type', unit: 'score', note: 'The six ladders include 24 turns.' },
};
for (const name of episodes) parts[name] = { name, group: 'Episode', unit: 'score', note: 'Number of turns passed in this episode.' };

const board: Leaderboard = {
  benchmark: 'simgen-bench-1-0-repair', url: feed + '#results', feed, terms,
  headline: 'A turn passes when the agent meets the new requirement and preserves all earlier checks. Each setting covers 47 turns.',
  parts,
  stats: {
    passed: { name: 'Turns passed', unit: 'count', better: 'higher' },
    episodeCompletion: { name: 'Episode completion', unit: '%', better: 'higher' },
    completed: { name: 'Episodes completed', unit: 'count', better: 'higher' },
    current: { name: 'Current turn', unit: '%', better: 'higher' },
    regressionFree: { name: 'Regression-free turns', unit: '%', better: 'higher' },
    timeouts: { name: 'Timeouts', unit: 'count', better: 'lower' },
    wallSeconds: { name: 'Wall time per turn', unit: 'seconds', better: 'lower' },
  },
  chart: {
    title: 'Pass rate vs. wall-clock time per turn',
    x: { key: 'wallSeconds', label: 'Wall time per turn', unit: 's', better: 'lower' },
    y: { key: 'score', label: 'Turn pass rate', unit: '%', better: 'higher' },
  },
  async fetch() {
    const data = await simgen('repair');
    const runs = data('Model|Effort|Turn pass|Turn 95% CI|Episode completion|Current turn|Reg.-free|MT turns|LAD turns|Timeouts|Wall s / turn', 20);
    const [header, ...matrix] = data(['', ...models].join('|'), 14, true);
    if (header.join('|') !== ['Episode', ...models.flatMap(() => efforts)].join('|')) throw new Error('Changed SimGen effort order');
    const seen = new Set<number>();
    return runs.map(([model, setting, result, ci, completion, current, regression, mt, lad, timeout, wall]) => {
      const column = 4 * models.indexOf(model) + efforts.indexOf(setting) + 1;
      if (!models.includes(model) || !efforts.includes(setting) || seen.has(column)) throw new Error('Bad SimGen repair row');
      seen.add(column);
      const { score, passed } = rate(result, 47);
      const ep = rate(completion, 13);
      const metrics: Record<string, number> = {
        passed, episodeCompletion: ep.score, completed: ep.passed, current: pct(current), regressionFree: pct(regression),
        mtPassed: count(mt, 23), ladPassed: count(lad, 24), timeouts: bounded(timeout, 47, true), wallSeconds: bounded(wall, 480),
      };
      let mtSum = 0, ladSum = 0, full = 0;
      matrix.forEach((row, i) => {
        const name = episodes[i], total = i >= 7 ? 4 : i === 4 ? 5 : 3;
        if (row[0] !== name + ' ' + total + ' turns') throw new Error('Changed SimGen episode');
        const n = metrics[name] = count(row[column], total);
        if (i < 7) mtSum += n;
        else ladSum += n;
        if (n === total) full++;
      });
      if (mtSum !== metrics.mtPassed || ladSum !== metrics.ladPassed || mtSum + ladSum !== passed || full !== ep.passed)
        throw new Error('Inconsistent SimGen episode totals');
      return { model, setting, score, ...interval(ci, score), metrics };
    });
  },
};
export default board;
