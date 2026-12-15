// OpenRCA tests whether language models can identify the root cause of 335 enterprise software
// failures from logs, metrics, and traces. The headline score is full root cause accuracy (%)
// from the official leaderboard data file in the Microsoft OpenRCA repository, alongside partial
// resolution accuracy across RCA-Agent and prompting baselines.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';

const feed = 'https://raw.githubusercontent.com/microsoft/OpenRCA/main/docs/src/data/modelData.ts';

const board: Leaderboard = {
  benchmark: 'openrca',
  url: 'https://microsoft.github.io/OpenRCA/',
  feed,
  terms: 'Microsoft publishes the OpenRCA repository and leaderboard data under the MIT License at https://github.com/microsoft/OpenRCA.',
  reference: ['RCA-Agent'],
  stats: {
    partial: {
      name: 'Partial resolution',
      unit: '%',
      better: 'higher',
      note: 'Share of failure cases with at least one root cause element identified correctly.',
    },
  },
  async fetch() {
    const src = await fetchText(feed);
    const block = src.split('export const modelData')[1];
    if (!block) throw new Error('Missing modelData array in OpenRCA leaderboard file');
    const rows: LeaderboardRow[] = [];
    const rowRe = /\{\s*name:\s*'([^']+)'\s*,\s*model:\s*'([^']+)'\s*,\s*org:\s*'([^']+)'\s*,\s*correct:\s*'([\d.]+)%'\s*,\s*partial:\s*'([\d.]+)%'\s*,\s*date:\s*'(\d{4}\/\d{1,2}\/\d{1,2})'\s*\}/g;
    for (const m of block.matchAll(rowRe)) {
      const [, method, model, org, correct, partial, rawDate] = m;
      const [y, mo, d] = rawDate.split('/');
      const date = `${y}-${mo.padStart(2, '0')}-${d.padStart(2, '0')}`;
      const isAgent = method === 'RCA-Agent';
      rows.push({
        model,
        score: Number(correct),
        harness: isAgent ? method : undefined,
        setting: isAgent ? undefined : method,
        submitter: org,
        date,
        metrics: { partial: Number(partial) },
      });
    }
    return checked(rows, 16);
  },
};

export default board;
