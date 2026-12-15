import type { Leaderboard } from './types.ts';
import { paperChartRows } from '../lib/boards/arxiv-throttled.ts';
import { completePaperScores, type PaperComponents } from '../lib/boards/complete-paper-scores.ts';

// ChemLLM, PDF pp. 3–5, Figure 4, green series, left to right. Figure 2b and the ChemBench description on p. 4.
const rows: PaperComponents[] = [
  {
    model: 'ChemLLM (OpenCompass paper, version unspecified)',
    setting: '5-shot',
    metrics: {
      nameConversion: 64.2,
      property: 72.2,
      molToCaption: 92.6,
      captionToMol: 52.4,
      product: 96.7,
      retrosynthesis: 88.3,
      yield: 49.7,
      temperature: 83.2,
      solvent: 44.7,
    },
    link: 'https://arxiv.org/pdf/2402.06852#page=5',
  },
];

const board: Leaderboard = {
  benchmark: 'chembench-opencompass',
  url: 'https://arxiv.org/abs/2402.06852',
  feed: 'https://arxiv.org/pdf/2402.06852',
  terms: 'Results from arXiv:2402.06852.',
  static: 'paper',
  headline: 'We average the nine five-shot task percentages printed in Figure 4, giving every task equal weight.',
  parts: {
    nameConversion: { name: 'Name conversion', unit: '%', better: 'higher', group: 'Task' },
    property: { name: 'Property prediction', unit: '%', better: 'higher', group: 'Task' },
    molToCaption: { name: 'Mol2caption', unit: '%', better: 'higher', group: 'Task' },
    captionToMol: { name: 'Caption2mol', unit: '%', better: 'higher', group: 'Task' },
    product: { name: 'Product prediction', unit: '%', better: 'higher', group: 'Task' },
    retrosynthesis: { name: 'Retrosynthesis', unit: '%', better: 'higher', group: 'Task' },
    yield: { name: 'Yield prediction', unit: '%', better: 'higher', group: 'Task' },
    temperature: { name: 'Temperature prediction', unit: '%', better: 'higher', group: 'Task' },
    solvent: { name: 'Solvent prediction', unit: '%', better: 'higher', group: 'Task' },
  },
  async fetch() {
    return paperChartRows(
      board.feed,
      '8781e4f3a17a5802bb831d5c934366e9a333787c1d95e1f385e816fafa0bdd93',
      completePaperScores(rows, {
        kind: 'mean',
        keys: [
          'nameConversion',
          'property',
          'molToCaption',
          'captionToMol',
          'product',
          'retrosynthesis',
          'yield',
          'temperature',
          'solvent',
        ],
      }),
    );
  },
};
export default board;
