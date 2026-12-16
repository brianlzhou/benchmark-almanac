import { publishedArxiv } from '../lib/boards/published-arxiv.ts';

// Table 2 groups runs by model. Tables 14 and 15 order them by score.
// Match on model and effort. The eleven main configurations also have report limits.
const main = [1, 4, 7, 10, 13, 16, 17, 18, 19, 20, 21];
const other = [2, 3, 5, 6, 8, 9, 11, 12, 14, 15];
const scores = {
  anchor: 'S3.T2', digest: '62b8a2ac5016d740f983', figureDigest: '4bda5b86bc968b36feb6',
  model: 0, harness: 1, setting: 2, score: 7,
  metrics: { engineering: 3, graphics: 4, office: 5, systems: 6 },
};
const reports = {
  anchor: 'A3.T14', digest: 'e77efac52b60f5e0309e', figureDigest: '377e8b56def0c57b6768',
  model: 0, metrics: { entries: 2, submitted: 3, matches: 4, medianHours: 6 },
};

export default publishedArxiv({
  benchmark: 'swe-sweep-gui',
  paper: '2612.23840',
  terms: 'The authors report the results in Tables 2, 14 and 15 of their paper on arXiv.',
  headline: 'The score is the share of 2,312 reference defects that a judge matched to reports across 110 applications. Each run allowed up to six hours per application.',
  harnesses: 'system',
  parts: {
    engineering: 'Engineering and scientific computing',
    graphics: 'Graphics and multimedia',
    office: 'Office and documents',
    systems: 'System and data management',
  },
  stats: {
    entries: { name: 'Reported defects', unit: 'count' },
    submitted: { name: 'Applications with a report', unit: 'count', note: 'Applications with at least one reported defect.' },
    matches: { name: 'Matched reference defects', unit: 'count', better: 'higher' },
    medianHours: { name: 'Median time per application', unit: 'hours', better: 'lower' },
    first20: { name: 'First 20 entries', unit: '%', better: 'higher', note: 'The judge considers at most the first 20 reports for each application.' },
    referenceLimit: { name: 'Reference count limit', unit: '%', better: 'higher', note: 'The report limit equals the number of reference defects for each application.' },
    first30: { name: 'First 30 entries', unit: '%', better: 'higher', note: 'The judge considers at most the first 30 reports for each application.' },
  },
  blocks: [
    {
      ...scores, rows: main,
      supplements: [
        { ...reports, rows: [1, 2, 4, 7, 17, 8, 10, 18, 15, 9, 16] },
        {
          anchor: 'A3.T15', digest: '8dd3be008189be4fd84e', figureDigest: '077680c1101612195c1d',
          model: 0, rows: [1, 2, 3, 4, 10, 5, 7, 11, 8, 6, 9],
          metrics: { first20: 2, referenceLimit: 3, first30: 4 },
        },
      ],
    },
    {
      ...scores, rows: other,
      supplements: [{ ...reports, rows: [3, 12, 6, 13, 5, 11, 14, 19, 20, 21] }],
    },
  ],
});
