// The branch now reports v3. Cite the same archived v2 table the importer reads.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { markdownTables } from '../lib/boards/github-markdown.ts';

const path = 'acb3bade01032ec984dbfe8a403b9f1739cfe8dc/results/baselines/models-30d/README.md';
const fields = ['Rank', 'Model', 'Completed', 'Day', 'Score', 'Final bank', 'API cost', 'Outcome'];
const roster = ['Claude Opus 5', 'GPT 5.6 Sol', 'Claude Sonnet 5', 'GPT 5.6 Luna', 'Claude Haiku 4.5'];

function currency(value: string, symbol: string) {
  if (!value.startsWith(symbol) || !/^(?:\d+|\d{1,3}(?:,\d{3})+)(?:\.\d+)?$/.test(value.slice(1))) {
    throw new Error('Invalid Prosus currency or amount');
  }
  const number = Number(value.slice(1).replaceAll(',', ''));
  if (!Number.isFinite(number)) throw new Error('Invalid Prosus amount');
  return number;
}

export function prosusV2(source: string): LeaderboardRow[] {
  const tables = markdownTables(source).filter(t => t[0].join('|') === fields.join('|'));
  if (!/\brecorded under the v2\b/.test(source) || !/\b30 simulated days, simulation seed 1(?=,|\s|$)/.test(source)
    || tables.length !== 1 || tables[0].length !== roster.length + 1) {
    throw new Error('Expected the archived five-model Prosus v2 baseline');
  }
  return tables[0].slice(1).map((cells, i) => {
    const [rank, model, completed, day, score, balance, cost, outcome] = cells;
    if (cells.length !== fields.length || rank !== String(i + 1) || model !== roster[i] || day !== '30'
      || completed !== 'True' || outcome !== 'Completed' || balance !== score) {
      throw new Error('Unexpected Prosus v2 submission at rank ' + (i + 1));
    }
    return {
      model, trials: 1, setting: '30 days, seed 1', harness: 'In-process MCP client',
      score: currency(score, '€'), cost: currency(cost, '$'),
    };
  });
}

const board: Leaderboard = {
  benchmark: 'prosus-vending-bench-2',
  url: 'https://github.com/ProsusAI/vending-bench/blob/' + path,
  feed: 'https://raw.githubusercontent.com/ProsusAI/vending-bench/' + path,
  static: 'paper',
  terms: 'Prosus retains the five v2 scores and API costs under Apache 2.0. Only the historical table and chart remain from this batch. https://github.com/ProsusAI/vending-bench/blob/main/README.md The raw file host serves no robots.txt rules.',
  costPer: 'run',
  async fetch() {
    return prosusV2(await fetchText(board.feed));
  },
};
export default board;
