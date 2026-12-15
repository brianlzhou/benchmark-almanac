// Tables 2 and 4 list the same ten best team systems. Appendix Table 7 adds indicator scores.
// Team abbreviations differ between tables. Verify identity, overall F1 and every repeated category.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';
import { fraction, pmcTable } from '../lib/boards/pub-clinical-tables.ts';

import { addHeartReports, factors, indicators, heartStats, heartParts } from '../lib/boards/pub-heart.ts';

const feed = 'https://pmc.ncbi.nlm.nih.gov/articles/PMC4978189/';
const board: Leaderboard = {
  benchmark: 'i2b2-uthealth-2014-heart-disease', static: 'paper', url: feed + '#T2', feed,
  terms: 'The organizers made their author manuscript available on PMC. The journal copyright and PMC terms apply.',
  headline: 'Micro F1 covers all eight risk factors on the 514 test records. Team reports add submissions and later systems to the organizers’ top ten.',
  stats: {
    ...heartStats,
    precision: { name: 'Micro precision', unit: 'score', better: 'higher' },
    recall: { name: 'Micro recall', unit: 'score', better: 'higher' },
  },
  parts: heartParts,
  async fetch() {
    const body = await fetchText(feed);
    const [header, ...runs] = pmcTable(body, 'T2', 11, 6);
    const [factorHeader, ...byFactor] = pmcTable(body, 'T4', 11, 10);
    const [teams, ...byIndicator] = pmcTable(body, 'T7', 29, 12);
    if (header.join('|') !== 'Rank|Team name|Micro Precision|Micro Recall|Micro F1|System' ||
        factorHeader.join('|') !== '|Overall|Hyperlip.|Obese|Med.|Hyperten.|CAD|Fam Hist.|Smoker|Diabetes') {
      throw new Error('Unexpected i2b2 2014 columns');
    }
    const indicatorLabels = ['CAD event','CAD mention','CAD symptom','CAD test','Diabetes A1c','Diabetes glucose','Diabetes mention',
      'FH not present','FH present','HL high chol .','HL high LDL','HL mention','HT high BP','HT mention','Obesity BMI',
      'Obesity mention','Smoker current','Smoker ever','Smoker never','Smoker past','Smoker unknown'];
    const normalize = (s: string) => s.replace(/[-\s]/g, '');
    const rows: LeaderboardRow[] = runs.map(([rank, submitter, precision, recall, f1, system], row) => {
      const [team, overall, ...values] = byFactor[row];
      if (Number(rank) !== row + 1 || normalize(teams[row + 2]) !== normalize(team) || fraction(overall) !== fraction(f1)) {
        throw new Error('Inconsistent 2014 risk factor ranking for ' + team);
      }
      const metrics: Record<string, number> = { precision: fraction(precision), recall: fraction(recall) };
      values.forEach((v, i) => { metrics['factor' + i] = fraction(v); });
      let index = 0;
      let label = 0;
      for (const [i, names] of indicators) {
        if (fraction(byIndicator[index++][row + 2]) !== metrics['factor' + i]) throw new Error('Indicator group does not match ' + factors[i]);
        for (let j = 0; j < names.length; j++) {
          const line = byIndicator[index++];
          if (line[0] !== indicatorLabels[label++]) throw new Error('Unexpected indicator ' + line[0]);
          metrics['indicator' + i + '_' + j] = fraction(line[row + 2]);
        }
      }
      return { model: team + ' (i2b2 2014)', submitter, setting: system === 'unknown' ? undefined : system, score: fraction(f1), metrics };
    });
    await addHeartReports(rows);
    return checked(rows, 18);
  },
};
export default board;
