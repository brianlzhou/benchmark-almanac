import type { Leaderboard } from './types.ts';
import { paperChartRows } from '../lib/boards/arxiv-throttled.ts';
import { completePaperScores, type PaperComponents } from '../lib/boards/complete-paper-scores.ts';

// §IV and §IV-A, Table II (S4.T2), PDF pp. 7–8.
const rows: PaperComponents[] = [
  {
    model: 'Diffusion Policy (ManiFeel)',
    setting: 'Vision only with proprioception, simulation',
    metrics: {
      peg: 14.0,
      pegSd: 1.0,
      usb: 49.0,
      usbSd: 3.0,
      powerPlug: 51.0,
      powerPlugSd: 2.0,
      gear: 63.0,
      gearSd: 2.0,
      nutBolt: 80.0,
      nutBoltSd: 3.0,
      bulb: 76.0,
      bulbSd: 2.0,
      reorient: 29.0,
      reorientSd: 2.0,
      search: 52.0,
      searchSd: 4.0,
      sort: 57.0,
      sortSd: 3.0,
    },
    trials: 3,
    link: 'https://arxiv.org/html/2505.18472#S4.T2',
  },
  {
    model: 'Diffusion Policy (ManiFeel)',
    setting: 'Vision + TacRGB with proprioception, simulation',
    metrics: {
      peg: 21.0,
      pegSd: 2.0,
      usb: 49.0,
      usbSd: 2.0,
      powerPlug: 51.0,
      powerPlugSd: 1.0,
      gear: 57.0,
      gearSd: 2.0,
      nutBolt: 78.0,
      nutBoltSd: 3.0,
      bulb: 72.0,
      bulbSd: 4.0,
      reorient: 39.0,
      reorientSd: 2.0,
      search: 69.0,
      searchSd: 1.0,
      sort: 72.0,
      sortSd: 2.0,
    },
    trials: 3,
    link: 'https://arxiv.org/html/2505.18472#S4.T2',
  },
  {
    model: 'Diffusion Policy (ManiFeel)',
    setting: 'Vision + TacFF with proprioception, simulation',
    metrics: {
      peg: 40.0,
      pegSd: 2.0,
      usb: 56.0,
      usbSd: 1.0,
      powerPlug: 58.0,
      powerPlugSd: 2.0,
      gear: 66.0,
      gearSd: 1.0,
      nutBolt: 81.0,
      nutBoltSd: 3.0,
      bulb: 81.0,
      bulbSd: 2.0,
      reorient: 28.0,
      reorientSd: 2.0,
      search: 52.0,
      searchSd: 2.0,
      sort: 60.0,
      sortSd: 2.0,
    },
    trials: 3,
    link: 'https://arxiv.org/html/2505.18472#S4.T2',
  },
];

const board: Leaderboard = {
  benchmark: 'manifeel',
  url: 'https://arxiv.org/abs/2505.18472',
  feed: 'https://arxiv.org/html/2505.18472',
  terms: 'Results from arXiv:2505.18472.',
  static: 'paper',
  headline:
    'We average the nine simulated task success rates in Table II equally for each Diffusion Policy sensing configuration, converting fractions to percentages.',
  parts: {
    peg: { name: 'Peg insertion', unit: '%', better: 'higher', group: 'Insertion' },
    usb: { name: 'USB insertion', unit: '%', better: 'higher', group: 'Insertion' },
    powerPlug: { name: 'Power plug insertion', unit: '%', better: 'higher', group: 'Insertion' },
    gear: { name: 'Gear assembly', unit: '%', better: 'higher', group: 'Insertion' },
    nutBolt: { name: 'Nut-bolt assembly', unit: '%', better: 'higher', group: 'Screwing' },
    bulb: { name: 'Bulb installation', unit: '%', better: 'higher', group: 'Screwing' },
    reorient: { name: 'Peg reorientation (occluded)', unit: '%', better: 'higher', group: 'Exploration' },
    search: { name: 'Object search (occluded)', unit: '%', better: 'higher', group: 'Exploration' },
    sort: { name: 'Ball sorting (dim)', unit: '%', better: 'higher', group: 'Exploration' },
  },
  stats: {
    pegSd: {
      name: 'Peg insertion SD',
      unit: '%',
      note: 'Standard deviation of task success across three seeds, in percentage points.',
    },
    usbSd: {
      name: 'USB insertion SD',
      unit: '%',
      note: 'Standard deviation of task success across three seeds, in percentage points.',
    },
    powerPlugSd: {
      name: 'Power plug insertion SD',
      unit: '%',
      note: 'Standard deviation of task success across three seeds, in percentage points.',
    },
    gearSd: {
      name: 'Gear assembly SD',
      unit: '%',
      note: 'Standard deviation of task success across three seeds, in percentage points.',
    },
    nutBoltSd: {
      name: 'Nut-bolt assembly SD',
      unit: '%',
      note: 'Standard deviation of task success across three seeds, in percentage points.',
    },
    bulbSd: {
      name: 'Bulb installation SD',
      unit: '%',
      note: 'Standard deviation of task success across three seeds, in percentage points.',
    },
    reorientSd: {
      name: 'Peg reorientation (occluded) SD',
      unit: '%',
      note: 'Standard deviation of task success across three seeds, in percentage points.',
    },
    searchSd: {
      name: 'Object search (occluded) SD',
      unit: '%',
      note: 'Standard deviation of task success across three seeds, in percentage points.',
    },
    sortSd: {
      name: 'Ball sorting (dim) SD',
      unit: '%',
      note: 'Standard deviation of task success across three seeds, in percentage points.',
    },
  },
  async fetch() {
    return paperChartRows(
      board.feed,
      'acc349cd6bd0b75a0d616aae1165ebb61557f9b3c6b427d8b2bcc86baec65cc7',
      completePaperScores(rows, {
        kind: 'mean',
        keys: ['peg', 'usb', 'powerPlug', 'gear', 'nutBolt', 'bulb', 'reorient', 'search', 'sort'],
      }),
    );
  },
};
export default board;
