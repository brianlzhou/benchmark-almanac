import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { checked } from '../lib/boards/project-site-tables.ts';

const feed = 'https://intuition.bio/blog-content/assets/chart-data-view.124d0cabf2b3.js';

interface Observation {
  model: string; display_model: string; category: string; effort: string; score: number;
  sd_families: number; attempts: number; n: number; cases: number; families: number;
  tokens: number; cost: number; wall: number;
  tokens_n: number; cost_n: number; wall_n: number;
  tokens_families: number; cost_families: number; wall_families: number;
}
const parts = { doing: 'Doing', seeing: 'Seeing', predicting: 'Predicting' };
const figures = {
  attempts: ['Scored attempts', 'count'], cases: ['Cases', 'count'], families: ['Task families', 'count'],
  tokens_n: ['Attempts with token counts', 'count'], cost_n: ['Attempts with cost estimates', 'count'],
  wall_n: ['Timed attempts', 'count'], tokens_families: ['Families with token counts', 'count'],
  cost_families: ['Families with cost estimates', 'count'], wall_families: ['Families with times', 'count'],
  tokens: ['Output tokens per attempt', 'tokens'], cost: ['Estimated cost per attempt', 'usd'],
  wall: ['Elapsed time per attempt', 'seconds'],
};
const stats: NonNullable<Leaderboard['stats']> = {};
for (const [prefix, label] of Object.entries({ overall: 'Overall', ...parts })) {
  for (const [key, [name, unit]] of Object.entries(figures)) {
    if (prefix === 'overall' && (key === 'tokens' || key === 'cost')) continue;
    stats[prefix + '_' + key] = { name: label + ' · ' + name, unit };
  }
}
const board: Leaderboard = {
  benchmark: 'biointuition-bench', url: 'https://intuition.bio/blog#score-and-resources', feed, stats, parts,
  terms: 'BioIntuition publishes a data file with observed scores for the charts in its public article. The site terms apply.',
  headline: 'The article reports family-weighted scores by reasoning effort. These runs cover all 52 cases and 23 families.',
  async fetch() {
    const match = (await fetchText(feed)).trim().match(/^window\.BIO_CHART_DATA\s*=\s*(\{[\s\S]*\});?$/);
    if (!match) throw new Error('Check BioIntuition data format');
    const { observed, coverage } = JSON.parse(match[1]) as {
      observed: Observation[];
      coverage: { families: Record<string, number>; cases: Record<string, number>; plannedRepeats: number };
    };
    if (coverage.cases.Overall !== 52 || coverage.families.Overall !== 23 || coverage.plannedRepeats !== 4)
      throw new Error('Check BioIntuition edition');
    const rows: LeaderboardRow[] = [];
    for (const o of observed) {
      if (o.category !== 'Overall' || o.cases !== 52 || o.families !== 23) continue;
      const metrics: Record<string, number> = {};
      for (const [key, category] of Object.entries({ overall: 'Overall', ...parts })) {
        const group = observed.filter((e) => e.model === o.model && e.effort === o.effort && e.category === category);
        const e = group[0];
        if (group.length !== 1 || e.cases !== coverage.cases[category] || e.families !== coverage.families[category]
            || e.attempts !== e.n || e.score < 0 || e.score > 1) throw new Error('Incomplete BioIntuition breakdown');
        if (category !== 'Overall') metrics[key] = e.score * 100;
        metrics[key + '_sd'] = e.sd_families * 100;
        for (const f of Object.keys(figures) as (keyof typeof figures)[]) {
          if (category === 'Overall' && (f === 'tokens' || f === 'cost')) continue;
          metrics[key + '_' + f] = e[f];
        }
      }
      // The site keys Astra 6.1 as GPT-6 Astra. Preserve the displayed version.
      const model = o.model === 'GPT-6 Astra' ? o.display_model : o.model;
      rows.push({ model, setting: o.effort, score: o.score * 100, tokens: o.tokens, cost: o.cost, metrics });
    }
    return checked(rows, 0, 100);
  },
};
export default board;
