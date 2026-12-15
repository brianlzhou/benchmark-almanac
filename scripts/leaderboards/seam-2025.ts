import type { Leaderboard, BoardStat } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { guardSnapshot } from '../lib/boards/np-r2-tables.ts';
import { decimal, projectRows, projectTable } from '../lib/boards/project-results.ts';

const feed = 'https://lilv98.github.io/SEAM-Website/';
const parts = {
  languageAcc: 'Language accuracy',
  visionAcc: 'Vision accuracy',
  visionLanguageAcc: 'Vision-language accuracy',
};
const stats: Record<string, BoardStat> = {
  lvAgree: { name: 'Language and vision agreement', unit: '%' },
  lVlAgree: { name: 'Language and combined input agreement', unit: '%' },
  vVlAgree: { name: 'Vision and combined input agreement', unit: '%' },
  allAgree: { name: 'Agreement across all three inputs', unit: '%' },
};
// All eight fields are fractions in the same table. Reject a switch to 0–100 at the source.
function percent(s: string): number {
  return Number((100 * decimal(s, 1)).toPrecision(12));
}

export default {
  benchmark: 'seam-2025',
  url: feed + '#leaderboard',
  feed,
  terms: 'Public interactive SEAM leaderboard on the authors’ project page (arXiv:2508.18179).',
  headline: 'Average accuracy with language, vision and combined inputs. Agreement measures how often responses coincide, including incorrect responses.',
  parts,
  stats,
  async fetch() {
    const rows = projectTable(await fetchText(feed), {
      header: [['Model', 'L Accuracy', 'V Accuracy', 'VL Accuracy', 'Avg Accuracy',
        'L-V Agreement', 'L-VL Agreement', 'V-VL Agreement', 'All Agreement']],
      groupLabels: ['Proprietary Models', 'Open-Source Models'], width: 9, min: 21,
    });
    return projectRows(rows, (r) => ({
      model: guardSnapshot(r[0]), score: percent(r[4]),
      metrics: {
        languageAcc: percent(r[1]), visionAcc: percent(r[2]), visionLanguageAcc: percent(r[3]),
        lvAgree: percent(r[5]), lVlAgree: percent(r[6]), vVlAgree: percent(r[7]), allAgree: percent(r[8]),
      },
    }));
  },
} satisfies Leaderboard;
