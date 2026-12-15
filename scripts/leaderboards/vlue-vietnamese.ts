import { createHash } from 'node:crypto';
import { parseAllHtmlTables } from '../lib/boards/pb2-ax11-tables.ts';
import { fetchText } from '../lib/util.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

// The public leaderboard supplies Score, which is absent from the paper’s Table 3.
const board: Leaderboard = {
  ...{
    benchmark: 'vlue-vietnamese',
    url: 'https://uitnlpgroup.github.io/VLUE/',
    feed: 'https://uitnlpgroup.github.io/VLUE/',
    terms: 'The UIT NLP Group publishes VLUE Standard Version results under CC BY-NC 4.0.',
    headline:
      'The VLUE Standard Version leaderboard reports each model’s Score across five Vietnamese language datasets. The authors give seven task measures. The paper and leaderboard disagree on CafeBERT’s POS result.',
    parts: {
      viquadEm: { name: 'UIT-ViQuAD 2.0 EM', unit: '%', better: 'higher' },
      viquadF1: { name: 'UIT-ViQuAD 2.0 F1', unit: '%', better: 'higher' },
      vinliAcc: { name: 'ViNLI accuracy', unit: '%', better: 'higher' },
      vinliF1: { name: 'ViNLI F1', unit: '%', better: 'higher' },
      vsmec: { name: 'VSMEC F1', unit: '%', better: 'higher' },
      vihos: { name: 'ViHOS F1', unit: '%', better: 'higher' },
      pos: { name: 'NIIVTB POS F1', unit: '%', better: 'higher' },
    },
    aliases: { DistilBERT: 'distilmbert', 'XLM-Roberta large': 'xlm-r-large', 'XLM-Roberta base': 'xlm-r-base' },
  },
  async fetch() {
    const body = await fetchText(board.feed);
    if (
      createHash('sha256').update(body).digest('hex') !== '2c7594e28dde14543f4a12c213176299246b064df880e6867c3a9d10511ffb83'
    )
      throw Error('Review the revised VLUE results and model links');
    const tables = parseAllHtmlTables(body.replace(/<!--[\s\S]*?-->/g, ''));
    if (tables.length !== 1 || tables[0].rows.length !== 10) throw Error('VLUE Standard Version table changed');
    const grid = tables[0].rows;
    const expected = [
      'CafeBERT',
      'XLM-Roberta large',
      'PhoBERT large',
      'PhoBERT base',
      'XLM-Roberta base',
      'mBERT',
      'WikiBERT',
      'DistilBERT',
    ];
    if (grid[0][3] !== 'Score' || grid[1].slice(4).join('/') !== 'EM/F1/Acc/F1/F1/F1/F1')
      throw Error('Unexpected VLUE headings');
    const number = (cell: string) => {
      if (!/^\d+\.\d+$/.test(cell) || Number(cell) > 100) throw Error('Invalid VLUE percentage');
      return Number(cell);
    };
    return grid.slice(2).map((r, index) => {
      if (r.length !== 11 || r[2] !== expected[index]) throw Error('VLUE model changed');
      const metrics: Record<string, number> = {};
      for (const [i, name] of ['viquadEm', 'viquadF1', 'vinliAcc', 'vinliF1', 'vsmec', 'vihos', 'pos'].entries()) {
        // The paper reports 84.04 and the leaderboard prints 86.04. Retain the published overall score only for this comparison.
        if (name === 'pos' && r[2] === 'CafeBERT') continue;
        metrics[name] = number(r[i + 4]);
      }
      const out: LeaderboardRow = {
        model: r[2],
        score: number(r[3]),
        metrics,
        setting: 'Standard Version',
        date: '2024-01-01',
      };
      if (r[1].startsWith('The UIT NLP Group')) out.submitter = 'The UIT NLP Group';
      return out;
    });
  },
};
export default board;
