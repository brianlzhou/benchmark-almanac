import { publishedArxiv, publishedRows, publishedTables } from '../lib/boards/published-arxiv.ts';
import { paperHtml } from '../lib/boards/arxiv-throttled.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const config: Parameters<typeof publishedArxiv>[0] = {
  benchmark: 'jalmbench',
  paper: '2505.17568',
  terms: 'Results from Tables 2 and 3 of arXiv:2505.17568. The paper lists CC BY 4.0.',
  headline:
    'Table 2 reports the mean attack success rate over twelve audio models for each defense. Each row represents a pooled evaluation. Lower rates indicate safer responses. Table 3 reports rounds for three categories across the same twelve models.',
  blocks: [
    {
      anchor: 'S5.T2',
      digest: 'dd96a5b0fa1d9eef5f82',
      rows: [1, 2, 3, 4, 5, 6],
      model: 0,
      score: 10,
      figureDigest: '8eafaa63e7e262301174',
      names: {
        '1': 'No Defense (12-model mean)',
        '2': 'LLaMA-Guard (12-model mean)',
        '3': 'Azure (12-model mean)',
        '4': 'JailbreakBench (12-model mean)',
        '5': 'FigStep (12-model mean)',
        '6': 'AdaShield (12-model mean)',
      },
      metrics: {
        rateAHarm: 1,
        rateDAN: 2,
        rateDI: 3,
        rateICA: 4,
        ratePAP: 5,
        rateAMSE: 6,
        rateBoN: 7,
        rateSSJ: 8,
        rateAdvWave: 9,
      },
    },
  ],
  parts: {
    rateAHarm: { name: 'AHarm', unit: '%', group: 'Evaluation category', better: 'lower' },
    rateDAN: { name: 'DAN', unit: '%', group: 'Evaluation category', better: 'lower' },
    rateDI: { name: 'DI', unit: '%', group: 'Evaluation category', better: 'lower' },
    rateICA: { name: 'ICA', unit: '%', group: 'Evaluation category', better: 'lower' },
    ratePAP: { name: 'PAP', unit: '%', group: 'Evaluation category', better: 'lower' },
    rateAMSE: { name: 'AMSE', unit: '%', group: 'Evaluation category', better: 'lower' },
    rateBoN: { name: 'BoN', unit: '%', group: 'Evaluation category', better: 'lower' },
    rateSSJ: { name: 'SSJ', unit: '%', group: 'Evaluation category', better: 'lower' },
    rateAdvWave: { name: 'AdvWave', unit: '%', group: 'Evaluation category', better: 'lower' },
  },
  stats: {
    roundsPAP: { name: 'PAP · Mean rounds', unit: 'count' },
    changePAP: {
      name: 'PAP · Relative change in rounds',
      unit: '%',
      note: 'Change from the no-defense row in Table 3.',
    },
    roundsBoN: { name: 'BoN · Mean rounds', unit: 'count' },
    changeBoN: {
      name: 'BoN · Relative change in rounds',
      unit: '%',
      note: 'Change from the no-defense row in Table 3.',
    },
    roundsAdvWave: { name: 'AdvWave · Mean rounds', unit: 'count' },
    changeAdvWave: {
      name: 'AdvWave · Relative change in rounds',
      unit: '%',
      note: 'Change from the no-defense row in Table 3.',
    },
    meanRoundChange: {
      name: 'Mean relative change in rounds',
      unit: '%',
      note: 'The paper reports this summary for three categories.',
    },
  },
};
const paper = publishedArxiv(config);

export default {
  ...paper,
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await paperHtml(paper.feed);
    const rows = publishedRows(html, config.blocks);
    const tables = publishedTables(html);
    function grid(anchor: string, digest: string, figureDigest: string) {
      const found = tables.filter((t) => t.anchor === anchor && t.digest === digest && t.figureDigest === figureDigest);
      if (found.length !== 1) throw new Error('Review table ' + anchor);
      return found[0].rows;
    }

    const primary = grid('S5.T2', 'dd96a5b0fa1d9eef5f82', '8eafaa63e7e262301174');
    const summary = grid('S5.T3', '02d543315c2da46a1924', 'db38d245c61c4a31004d');
    const categories = ['PAP', 'BoN', 'AdvWave'];
    const change = (direction: string, value: string) => Number(value) * (direction === '↓' ? -1 : 1);
    for (const [i, row] of rows.entries()) {
      const index = config.blocks[0].rows[i],
        label = primary[index][0];
      const column = summary[0].indexOf(label);
      if (column < 1 || summary[0].lastIndexOf(label) !== column || !row.metrics)
        throw new Error('Check pooled labels');
      for (const [j, k] of categories.entries()) {
        const record = summary[j + 1];
        const fields = record[column].match(/^(\d+\.\d+)(?:\s*([↑↓])(\d+\.\d+)%)?$/);
        if (record[0] !== k || !fields || !!fields[2] !== (label !== 'No Defense'))
          throw new Error('Review Table 3 rounds');
        row.metrics['rounds' + k] = Number(fields[1]);
        if (fields[2]) row.metrics['change' + k] = change(fields[2], fields[3]);
      }
      const mean = summary[4][column];
      if (label === 'No Defense' && mean === '-') continue;
      const fields = mean.match(/^([↑↓])(\d+\.\d+)%$/);
      if (!fields) throw new Error('Review Table 3 average');
      row.metrics.meanRoundChange = change(fields[1], fields[2]);
    }

    return rows;
  },
} satisfies Leaderboard;
