import { publishedArxiv, publishedRows } from '../lib/boards/published-arxiv.ts';
import { paperHtml } from '../lib/boards/arxiv-throttled.ts';
import type { Leaderboard } from './types.ts';
const config: Parameters<typeof publishedArxiv>[0] = {
  benchmark: 'llmeval-2',
  paper: '2308.01862',
  terms: 'Results from Table 1 of arXiv:2308.01862. The paper lists CC BY 4.0.',
  headline:
    'Table 1 reports accuracy against human preferences on 2,553 LLMEval² examples. The evaluators use GPT-3.5 Turbo. Macro-F1 and kappa retain the paper’s decimal scale.',
  stats: {
    macroF1: { name: 'Macro-F1', unit: 'score', better: 'higher' },
    kappa: { name: 'Kappa', unit: 'score', better: 'higher' },
  },
  blocks: [
    {
      anchor: 'S5.T1',
      digest: '3a573f24bf160fed7967',
      rows: [2, 3, 4, 5, 6],
      model: 0,
      score: [7, 100],
      names: {
        '2': 'FairEval (GPT-3.5 Turbo, 2023)',
        '3': 'WideDeep (GPT-3.5 Turbo, 2023)',
        '4': 'WideDeep (GPT-3.5 Turbo, 2023)',
        '5': 'WideDeep (GPT-3.5 Turbo, 2023)',
        '6': 'WideDeep (GPT-3.5 Turbo, 2023)',
      },
      settings: { '3': 'c1 mean', '4': 'c2 first layer vote', '5': 'c2 second layer vote', '6': 'c2 all layers vote' },
      metrics: { macroF1: 8, kappa: 9 },
    },
  ],
};
const paper = publishedArxiv(config);
const board: Leaderboard = {
  ...paper,
  async fetch() {
    const html = await paperHtml(paper.feed);
    // The shared parser discards superscripts in names. Check them before using its grid.
    for (const label of ['LLMEval<sup id="S5.T1.7.1.4.1.1" class="ltx_sup">2</sup> Benchmark'])
      if (!html.includes(label)) throw Error('Changed paper identity');
    const rows = publishedRows(html, config.blocks);
    return rows;
  },
};
export default board;
