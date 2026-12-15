// Stubbs et al., JAMIA 2019, DOI 10.1093/jamia/ocz163, Table 2 (#ocz163-T2), Rank, Team and Micro F1. Top-performing systems identifies the best run from each of ten teams.
import type { Leaderboard } from './types.ts';
import { checked, grid } from '../lib/boards/arxiv-span-tables.ts';
import { numberIn, reviewedTable } from '../lib/boards/doi-source-table.ts';
import { fetchText } from '../lib/util.ts';
import { tables } from '../lib/html.ts';

const feed = 'https://pmc.ncbi.nlm.nih.gov/articles/PMC6798568/';

export default {
  benchmark: '2018-n2c2-cohort-selection-for-clinical-trials',
  url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC6798568/#ocz163-T2',
  feed,
  static: 'paper',
  terms: 'The n2c2 organizers publish the shared-task results in JAMIA. PubMed Central hosts the article.',
  headline: 'The n2c2 organizers report each leading system’s best run across 13 eligibility criteria for 86 test patients. The score is their overall micro F1.',
  parts: {
    abdominal: 'ABDOMINAL',
    cad: 'ADVANCED-CAD',
    alcohol: 'ALCOHOL-ABUSE',
    aspirin: 'ASP-FOR-MI',
    creatinine: 'CREATININE',
    supplements: 'DIETSUPP-2MOS',
    drugs: 'DRUG-ABUSE',
    english: 'ENGLISH',
    hba1c: 'HBA1C',
    keto: 'KETO-1YR',
    diabetes: 'MAJOR-DIABETES',
    decisions: 'MAKES-DECISIONS',
    mi: 'MI-6MOS',
  },
  stats: {
    rank: { name: 'Official rank', unit: 'count', better: 'lower' },
    patients: { name: 'Test patients', unit: 'count' },
  },
  async fetch() {
    const grids = tables(await fetchText(feed)).map(grid);
    const ranking = reviewedTable(grids, '4f5a16b78a3f02a36a9b');
    const criteria = reviewedTable(grids, '2e943173f9d37b454148');
    const keys = ['abdominal', 'cad', 'alcohol', 'aspirin', 'creatinine', 'supplements', 'drugs',
      'english', 'hba1c', 'keto', 'diabetes', 'decisions', 'mi'];
    const percent = (s: string) => Number((100 * numberIn(s.replace(/ a$/, ''))).toFixed(2));
    return checked(ranking.slice(1).map(([rank, team, method, , total], i) => {
      const [name, rounded, ...values] = criteria[i + 1];
      const score = percent(total);
      if (numberIn(rank) !== i + 1 || Math.abs(percent(rounded) - score) > 0.05001 || values.length !== keys.length) {
        throw new Error('The n2c2 rankings and criterion scores disagree');
      }
      const metrics: Record<string, number> = { rank: numberIn(rank), patients: 86 };
      keys.forEach((key, j) => { metrics[key] = percent(values[j]); });
      const kind = method.startsWith('Hybrid') ? 'Hybrid' : 'Rule-based';
      return { model: name + ' n2c2 system', submitter: team, setting: kind + ', best run', score, metrics };
    }), 10);
  },
} satisfies Leaderboard;
