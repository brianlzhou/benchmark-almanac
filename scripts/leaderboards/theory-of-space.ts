import { fetchText } from '../lib/util.ts';
import { jsLiteral } from '../lib/html.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const route = ['direction', 'persp.take', 'perc.dec', 'act2view', 'view2act'];
const survey = ['alloc.map', 'ment.rot', 'loc2view', 'view2loc'];
const names = ['Direction', 'Perspective taking', 'Perc. dec.', 'Action to view', 'View to action',
  'Allocentric map', 'Mental rotation', 'Location to view', 'View to location'];
type Run = { type: string; name: string; exp?: number; route: number[]; survey: number[]; avg: number };
type Results = Record<string, Record<string, Run[]>>;
function percent(x: number): number {
  if (!Number.isFinite(x) || x < 0 || x > 1) throw new Error('Invalid Theory of Space fraction');
  return Number((x * 100).toFixed(1));
}
const board: Leaderboard = {
  benchmark: 'theory-of-space',
  url: 'https://theory-of-space.github.io/#leaderboard',
  feed: 'https://theory-of-space.github.io/',
  terms: 'The authors publish four tables on the Theory of Space project page. See the project site for terms.',
  headline: 'Each row gives the nine-task average for one condition. Active agents explore. Passive models read recorded observations. Compare models within the same condition.',
  parts: Object.fromEntries([...route, ...survey].map((k, i) => [k, { name: names[i], group: i < 5 ? 'Route' : 'Survey' }])),
  stats: { steps: { name: 'Average exploration steps', unit: 'count', better: 'lower' } },
  async fetch() {
    const page = await fetchText(this.feed, {}, 1);
    // Follow only the site's own versioned evaluation asset.
    const links = [...page.matchAll(/src="(\/_astro\/EvaluationSection[.a-zA-Z0-9_-]+\.js)"/g)];
    if (links.length !== 1 || !page.includes('id="leaderboardBody"')) throw new Error('Theory of Space evaluation table changed');
    const script = await fetchText(new URL(links[0][1], this.feed).href, {}, 1);
    const columns = [...script.matchAll(/<th class="col-header"><span>([^<]+)<\/span>/g)].map(m => m[1]);
    if (columns.join('|') !== [...route, ...survey].join('|') || !script.includes('.avg*100).toFixed(1)')) {
      throw new Error('Theory of Space columns or units changed');
    }
    const start = script.indexOf('{active:{vision:[');
    if (start < 0) throw new Error('No Theory of Space results object');
    // Restore zeroes omitted before decimal points by the minifier. Never run the site script.
    const block = script.slice(start).replace(/([[:,])\.(?=\d)/g, '$10.');
    const matrix = jsLiteral<Results>(block, 0);
    const rows: LeaderboardRow[] = [];
    if (Object.keys(matrix).sort().join() !== 'active,passive') throw new Error('Theory of Space modes changed');
    for (const mode of ['active','passive']) {
      if (Object.keys(matrix[mode]).sort().join() !== 'text,vision') throw new Error('Theory of Space worlds changed');
      for (const world of ['vision','text']) {
        const table = matrix[mode][world];
        const setting = mode + ' ' + world;
        if (!Array.isArray(table) || table.length < (world === 'vision' ? 5 : 6)) throw new Error('Incomplete Theory of Space table ' + setting);
        const seen = new Set<string>();
        for (const run of table) {
          if (typeof run.name !== 'string' || !run.name.trim() || seen.has(run.name) ||
              !Array.isArray(run.route) || run.route.length !== route.length ||
              !Array.isArray(run.survey) || run.survey.length !== survey.length ||
              !['proprietary','openweight'].includes(run.type)) throw new Error('Invalid Theory of Space row in ' + setting);
          seen.add(run.name);
          const metrics: Record<string, number> = {};
          route.forEach((k,i) => metrics[k] = percent(run.route[i]));
          survey.forEach((k,i) => metrics[k] = percent(run.survey[i]));
          if (mode === 'active') {
            if (typeof run.exp !== 'number' || !Number.isFinite(run.exp) || run.exp < 0) throw new Error('Invalid Theory of Space step count');
            metrics.steps = run.exp;
          } else if (run.exp !== undefined) throw new Error('Unexpected steps for a passive run');
          rows.push({ model: run.name, setting, open: run.type === 'openweight', score: percent(run.avg), metrics });
        }
      }
    }
    return rows;
  },
};
export default board;
