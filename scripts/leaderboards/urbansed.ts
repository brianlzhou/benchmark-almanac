// FLAM Table 1 uses PSDS1 points. The student model release reports
// fractions, including three seeds, a mean and a standard deviation.
import type { BoardStat, Leaderboard, LeaderboardRow } from './types.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';
import { sourceTable, numberIn, reviewedTable } from '../lib/boards/doi-source-table.ts';
import { markdownTables } from '../lib/boards/github-markdown.ts';
import { fetchText } from '../lib/util.ts';

const feed = 'https://arxiv.org/html/2505.05335';
const student = {
  name: 'CNN-SED and MAT-SED',
  url: 'https://github.com/kyuchia/cnn-mat-sed#results',
  feed: 'https://raw.githubusercontent.com/kyuchia/cnn-mat-sed/HEAD/README.md',
  terms: 'The CNN-SED and MAT-SED implementation publishes the test results and evaluation procedures in the public repository.',
};
const scores = [
  ['psds1', 'PSDS1'], ['psds2', 'PSDS2'], ['event', 'Event-based macro F1'], ['segment', 'Segment-based macro F1'],
];
const stats: Record<string, BoardStat> = {
  auroc: { name: 'Frame-level AUROC', unit: '%', better: 'higher' },
  encoderRate: { name: 'Encoder learning rate', unit: 'score' },
  contextRate: { name: 'Context learning rate', unit: 'score' },
  consistency: { name: 'Maximum consistency weight', unit: 'score' },
};
const seeds = ['21', '42', '123'];
for (const [key, name] of scores) {
  stats[key] = { name: name + ' mean (0–1)', unit: 'score', better: 'higher' };
  stats[key + 'Deviation'] = { name: name + ' standard deviation (0–1)', unit: 'score' };
  for (const seed of seeds) stats[key + 'Seed' + seed] = { name: name + ' at seed ' + seed + ' (0–1)', unit: 'score', better: 'higher' };
}

async function students(): Promise<LeaderboardRow[]> {
  const doc = await fetchText(student.feed);
  if (!doc.includes('URBAN-SED_v2.0.0') || !doc.includes('student model, test set')) throw new Error('UrbanSED test settings changed');
  const all = markdownTables(doc);
  reviewedTable(all, 'f83465098f6078216970'); // Metric definitions.
  const summary = reviewedTable(all, '0de88c9e8e3d6b450875');
  const tuning = ['ef8953d05721e9e2563b', '73c699bd4772c4079f6b'].map(d => reviewedTable(all, d));
  const grids = ['76adebd75711902407c5', '4fff890539f5f651208c', '4e141ebaafc8e6a2ff72', '86ef69377ddcbd21f714'];
  return grids.map((digest, index) => {
    const [model, setting, published] = summary[index + 1];
    const heading = '### Urban-SED — ' + model + ' ' + setting + ' (Student, Test Set)';
    const section = doc.split(heading)[1]?.split('\n###')[0];
    if (!section) throw new Error('Missing UrbanSED test table');
    const table = reviewedTable(markdownTables(section), digest);
    if (table[1][4] !== published) throw new Error('UrbanSED summary and seed table differ');
    const params = tuning[Math.floor(index / 2)], pos = setting === 'Baseline' ? 3 : 4;
    const metrics: Record<string, number> = {
      encoderRate: numberIn(params[1][pos]), contextRate: numberIn(params[2][pos]), consistency: numberIn(params[3][pos]),
    };
    for (const [j, [key]] of scores.entries()) {
      const line = table[j + 1];
      const [avg, deviation] = line[4].split(' ± ');
      metrics[key] = numberIn(avg);
      metrics[key + 'Deviation'] = numberIn(deviation);
      seeds.forEach((seed, k) => { metrics[key + 'Seed' + seed] = numberIn(line[k + 1]); });
    }
    // Read the published mean directly. Do not recompute it from rounded seeds.
    return { model, source: 'student', setting: setting + ' student, mean of three seeds', trials: 3,
      score: numberIn(published.split(' ± ')[0] + 'e2'), metrics };
  });
}

export default {
  benchmark: 'urbansed',
  url: 'https://arxiv.org/abs/2505.05335',
  feed,
  host: 'FLAM authors',
  static: 'paper',
  terms: 'The authors publish these results in the paper at https://arxiv.org/abs/2505.05335.',
  headline: 'The score is PSDS1 on a 0–100 scale. The FLAM comparison reports frame-level AUROC. The supervised student models report means across three seeds, with the original fractions retained.',
  stats,
  sources: { student },
  async fetch() {
    const t = await sourceTable(feed, '45d0c78a2f4daeacb549');
    const flam = t.slice(2).map(r => ({
      model: r[0].replace(/ (?:∗|\(proposed\)|\(reported\))$/, ''),
      setting: r[0].includes('∗') ? 'Trained on FLAM data' : r[0].includes('(reported)') ? 'Original reported result' : undefined,
      score: numberIn(r[8]),
      metrics: r[9] === '-' ? undefined : { auroc: numberIn(r[9]) },
    }));
    return checked([...flam, ...await students()], 8);
  },
} satisfies Leaderboard;
