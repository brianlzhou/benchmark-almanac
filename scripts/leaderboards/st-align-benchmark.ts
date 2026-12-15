import type { Leaderboard } from './types.ts';
import { paperChartRows } from '../lib/boards/arxiv-throttled.ts';
import { completePaperScores, type PaperComponents } from '../lib/boards/complete-paper-scores.ts';

// Table 2, page 6. Section 4, validation data. Appendix Section 10, page 14.
const rows: PaperComponents[] = [
  {
    model: 'GroundingGPT 7B · two-stage ST-Align baseline',
    params: 7,
    metrics: {
      stvgTime50: 7.1,
      stvgTime: 12.2,
      stvgSpace50: 2.9,
      stvg: 9.2,
      elcTime50: 4.8,
      elcTime: 6.6,
      elcSpace50: 2.1,
      elc: 6.4,
      meteor: 8.2,
      svgSpace30: 19.7,
      svgSpace50: 5.4,
      svg: 17.9,
    },
    setting: 'All three tasks',
  },
  {
    model: 'LLaVA-ST 7B',
    params: 7,
    metrics: {
      stvgTime50: 44.6,
      stvgTime: 43.8,
      stvgSpace50: 21.1,
      stvg: 22.8,
      elcTime50: 60.4,
      elcTime: 60.0,
      elcSpace50: 32.4,
      elc: 33.5,
      meteor: 24.7,
      svgSpace30: 47.2,
      svgSpace50: 30.9,
      svg: 32.5,
    },
    setting: 'All three tasks',
  },
];

const board: Leaderboard = {
  benchmark: 'st-align-benchmark',
  url: 'https://arxiv.org/abs/2501.08282',
  feed: 'https://arxiv.org/html/2501.08282',
  terms: 'Results from arXiv:2501.08282.',
  static: 'paper',
  headline:
    'Mean spatial intersection over union across STVG, ELC and SVG, expressed as a percentage. The three tasks receive equal weight. Temporal overlap and caption quality remain separate.',
  parts: {
    stvg: { name: 'Spatial-temporal video grounding', unit: '%', better: 'higher' },
    elc: { name: 'Event localization and captioning', unit: '%', better: 'higher' },
    svg: { name: 'Spatial video grounding', unit: '%', better: 'higher' },
  },
  stats: {
    stvgTime50: { name: 'STVG · Temporal IoU above 0.5', unit: '%', better: 'higher' },
    stvgTime: { name: 'STVG · Temporal IoU mean', unit: '%', better: 'higher' },
    stvgSpace50: { name: 'STVG · Spatial IoU above 0.5', unit: '%', better: 'higher' },
    elcTime50: { name: 'ELC · Temporal IoU above 0.5', unit: '%', better: 'higher' },
    elcTime: { name: 'ELC · Temporal IoU mean', unit: '%', better: 'higher' },
    elcSpace50: { name: 'ELC · Spatial IoU above 0.5', unit: '%', better: 'higher' },
    meteor: { name: 'ELC · METEOR', unit: 'score', better: 'higher' },
    svgSpace30: { name: 'SVG · Spatial IoU above 0.3', unit: '%', better: 'higher' },
    svgSpace50: { name: 'SVG · Spatial IoU above 0.5', unit: '%', better: 'higher' },
  },
  async fetch() {
    return paperChartRows(
      board.feed,
      'c9e3990ce029a9f35f9aacb217ed5a75a8b28c7993044e831f7b7dc23ceac4de',
      completePaperScores(rows, { kind: 'mean', keys: ['stvg', 'elc', 'svg'] }),
    );
  },
};
export default board;
