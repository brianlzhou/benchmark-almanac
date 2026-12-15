import type { Leaderboard } from './types.ts';
import { verifiedResultTable } from '../lib/boards/verified-ltx-result.ts';
import { guardSnapshot } from '../lib/boards/pb2-ax11-tables.ts';

// Section 3 combines Diverse and Hard in Mix. The paper fits each Elo rating
// separately. The outside benchmarks in columns 2 and 6 are comparisons only.
function rating(cell: string) {
  const m = /^(\d+) \(\+(\d+)\/-(\d+)\)$/.exec(cell);
  if (!m) throw new Error('Unexpected WizardArena interval');
  const score = Number(m[1]);
  return { score, low: score - Number(m[3]), high: score + Number(m[2]) };
}

const board: Leaderboard = {
  benchmark: 'wizardarena',
  url: 'https://arxiv.org/abs/2407.10627',
  feed: 'https://arxiv.org/html/2407.10627',
  static: 'paper',
  terms: 'Table 4 of arXiv:2407.10627 supplies these ratings. The paper lists the arXiv perpetual non-exclusive license.',
  headline: 'WizardArena Mix combines 1,000 Diverse and 1,000 Hard samples. The authors report median Elo over 100 bootstrap samples with 95% confidence limits and Llama-2-70B-Chat at 1,100.',
  parts: { diverse: 'Diverse', hard: 'Hard' },
  stats: {
    diverseLow: { name: 'Diverse 95% lower bound', unit: 'elo' },
    diverseHigh: { name: 'Diverse 95% upper bound', unit: 'elo' },
    hardLow: { name: 'Hard 95% lower bound', unit: 'elo' },
    hardHigh: { name: 'Hard 95% upper bound', unit: 'elo' },
  },
  async fetch() {
    const rows = await verifiedResultTable(board.feed, 'S3.T4', 'd6207694d11a980457b604ddf6158a94597307aea323010de9e4da5ae5252b3f');
    if (rows.length !== 33 || !rows[0][4].includes('Mix-ELO')) throw new Error('Unexpected WizardArena grid');
    return rows.slice(1).map(([name, , diverse, hard, mix]) => {
      const model = guardSnapshot(name.normalize('NFKC').replace(/^WizardLM- β -(7B|8x22B)- I ([0-3])$/, 'WizardLM-β-$1-I$2'));
      const d = rating(diverse), h = rating(hard);
      return {
        model, ...rating(mix),
        metrics: { diverse: d.score, hard: h.score, diverseLow: d.low, diverseHigh: d.high, hardLow: h.low, hardHigh: h.high },
      };
    });
  },
};
export default board;
