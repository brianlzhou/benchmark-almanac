import type { Leaderboard } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { guardSnapshot } from '../lib/boards/np-ax5-tables.ts';
import { byColumn, decimal, projectRows, projectTable } from '../lib/boards/project-results.ts';

const feed = 'https://teambench.github.io/';

export default {
  benchmark: 'teambench',
  url: feed + '#leaderboard',
  feed,
  terms: 'The TeamBench authors publish the leaderboard and accept submissions through their repository (arXiv:2605.07073).',
  headline: 'Full Team pass rate on the 90-task subset. The planner, executor and verifier have different permissions. The other four conditions use the same tasks.',
  stats: {
    solo: { name: 'Solo Agent Pass Rate', unit: '%', better: 'higher' },
    restricted: { name: 'Restricted Solo Pass Rate', unit: '%', better: 'higher' },
    noPlan: { name: 'Team Without Planner Pass Rate', unit: '%', better: 'higher' },
    noEval: { name: 'Team Without Verifier Pass Rate', unit: '%', better: 'higher' },
  },
  async fetch() {
    const page = (await fetchText(feed)).replace(/<!--[\s\S]*?-->/g, '');
    const section = page.match(/<section\b[^>]*\bid="leaderboard"[^>]*>([\s\S]*?)<\/section>/g);
    if (section?.length !== 1 || !section[0].includes('TeamBench-90') || !section[0].includes('pass rate (%)')) {
      throw new Error('Expected the TeamBench-90 pass rate leaderboard');
    }
    const rows = projectTable(section[0], {
      header: [['#', 'Model', 'Org', 'Solo', 'Restricted', 'No Plan', 'No Eval', 'Full', 'Date']],
      width: 9, min: 13,
    });
    // Org names the model provider. Date has no run or submission qualifier.
    return projectRows(rows, (r) => ({
      model: guardSnapshot(r[1]), score: decimal(r[7]),
      metrics: byColumn(r, ['solo', 'restricted', 'noPlan', 'noEval'], 3),
    }));
  },
} satisfies Leaderboard;
