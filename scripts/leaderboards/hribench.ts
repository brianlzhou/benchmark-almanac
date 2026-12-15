import type { Leaderboard } from './types.ts';
import { paperChartRows } from '../lib/boards/arxiv-throttled.ts';
import { completePaperScores, type PaperComponents } from '../lib/boards/complete-paper-scores.ts';

// Table 1 on page 5 and Section 2.
const rows: PaperComponents[] = [
  {
    model: 'Gemini-2.5-pro (version unspecified)',
    setting: 'Five domains',
    metrics: {
      relationship: 38.0,
      identification: 82.0,
      verbal: 83.0,
      nonverbal: 45.0,
      navigation: 32.0,
      fourDomain: 49.0,
      fourLatency: 19.33,
    },
    link: 'https://arxiv.org/html/2506.20566#S3.T1',
  },
  {
    model: 'Gemini-1.5-pro (version unspecified)',
    setting: 'Five domains',
    metrics: {
      relationship: 31.0,
      identification: 69.0,
      verbal: 64.0,
      nonverbal: 38.0,
      navigation: 30.0,
      fourDomain: 40.0,
      fourLatency: 2.66,
    },
    link: 'https://arxiv.org/html/2506.20566#S3.T1',
  },
  {
    model: 'Gemini-1.5-flash (version unspecified)',
    setting: 'Five domains',
    metrics: {
      relationship: 31.0,
      identification: 68.0,
      verbal: 45.0,
      nonverbal: 35.0,
      navigation: 27.0,
      fourDomain: 34.0,
      fourLatency: 2.68,
    },
    link: 'https://arxiv.org/html/2506.20566#S3.T1',
  },
  {
    model: 'InternVL2.5-8B',
    setting: 'Five domains',
    metrics: {
      relationship: 28.0,
      identification: 63.0,
      verbal: 50.0,
      nonverbal: 26.0,
      navigation: 22.0,
      fourDomain: 31.0,
      fourLatency: 1.4,
    },
    link: 'https://arxiv.org/html/2506.20566#S3.T1',
    params: 8.08,
  },
  {
    model: 'InternVL2.5-4B',
    setting: 'Five domains',
    metrics: {
      relationship: 33.0,
      identification: 57.0,
      verbal: 42.0,
      nonverbal: 20.0,
      navigation: 25.0,
      fourDomain: 30.0,
      fourLatency: 0.88,
    },
    link: 'https://arxiv.org/html/2506.20566#S3.T1',
    params: 3.71,
  },
  {
    model: 'InternVL2.5-2B',
    setting: 'Five domains',
    metrics: {
      relationship: 2.0,
      identification: 34.0,
      verbal: 29.0,
      nonverbal: 15.0,
      navigation: 2.0,
      fourDomain: 12.0,
      fourLatency: 0.65,
    },
    link: 'https://arxiv.org/html/2506.20566#S3.T1',
    params: 2.21,
  },
  {
    model: 'InternVL2.5-1B',
    setting: 'Five domains',
    metrics: {
      relationship: 9.0,
      identification: 25.0,
      verbal: 17.0,
      nonverbal: 1.0,
      navigation: 14.0,
      fourDomain: 10.0,
      fourLatency: 0.51,
    },
    link: 'https://arxiv.org/html/2506.20566#S3.T1',
    params: 0.9,
  },
];

const board: Leaderboard = {
  benchmark: 'hribench',
  url: 'https://arxiv.org/abs/2506.20566',
  feed: 'https://arxiv.org/html/2506.20566',
  terms: 'Results from arXiv:2506.20566.',
  static: 'paper',
  headline:
    'We average accuracy across five domains of 200 questions each for models that completed all five. The paper’s comparison excludes identification.',
  aliases: {
    'InternVL2.5-8B': 'internvl2-5-8b',
    'InternVL2.5-4B': 'internvl2-5-4b',
    'InternVL2.5-2B': 'internvl2-5-2b',
    'InternVL2.5-1B': 'internvl2-5-1b',
  },
  parts: {
    relationship: { name: 'Relationship', unit: '%', better: 'higher', group: 'Domain' },
    identification: { name: 'Identification', unit: '%', better: 'higher', group: 'Domain' },
    verbal: { name: 'Verbal', unit: '%', better: 'higher', group: 'Domain' },
    nonverbal: { name: 'Non-Verbal', unit: '%', better: 'higher', group: 'Domain' },
    navigation: { name: 'Navigation', unit: '%', better: 'higher', group: 'Domain' },
    fourDomain: {
      name: 'Published four-domain accuracy',
      group: 'Published comparison',
      unit: '%',
      better: 'higher',
      note: 'The authors leave out identification in their average across models.',
    },
  },
  stats: {
    fourLatency: {
      name: 'Mean latency for four domains',
      unit: 'seconds',
      better: 'lower',
      note: 'Seconds per question for the four domains in the published comparison. This omits identification.',
    },
  },
  async fetch() {
    return paperChartRows(
      board.feed,
      '9cbe16328bd1f27347ca053c75fabcf32af63cf291935ea85cf696efba51ee98',
      completePaperScores(rows, {
        kind: 'mean',
        keys: ['relationship', 'identification', 'verbal', 'nonverbal', 'navigation'],
      }),
    );
  },
};
export default board;
