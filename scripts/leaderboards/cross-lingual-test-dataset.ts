// The Cross-lingual Test Dataset measures image retrieval recall across 11 languages.
// The source reports no overall score. Retain the existing mean across all 11 languages.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { numberCell, paperHtml } from '../lib/boards/arxiv-throttled.ts';
import { paperTables, grid, checked } from '../lib/boards/arxiv-span-tables.ts';
import { completePaperScores } from '../lib/boards/complete-paper-scores.ts';

const FEED = 'https://arxiv.org/html/2012.05107';
const languages = ['en', 'de', 'fr', 'it', 'es', 'ru', 'ja', 'zh', 'pl', 'tr', 'ko'];

export function xtdRows(html: string): LeaderboardRow[] {
  const matches = paperTables(html).map(grid).filter(([header]) =>
    header?.join('|') === ['Model', ...languages].join('|'));
  if (matches.length !== 1 || matches[0].length !== 5) throw new Error('XTD-10 table changed');
  const rows = matches[0].slice(1).map(([label, ...cells]) => {
    // The paper uses subscripts for the training setting of each encoder.
    const identity = /^(LASER|mUSE)_\{(M3L|PATR)\}$/.exec(label);
    if (!identity || cells.length !== languages.length) throw new Error('XTD-10 configuration changed');
    const metrics = Object.fromEntries(languages.map((key, i) => {
      const value = numberCell(cells[i].replace(/^\./, '0.'));
      if (value < 0 || value > 1) throw new Error('Invalid XTD-10 recall');
      return [key, value];
    }));
    return { model: identity[1], setting: identity[2], metrics };
  });
  return checked(completePaperScores(rows, { kind: 'mean', keys: languages }), 4);
}

const board: Leaderboard = {
  benchmark: 'cross-lingual-test-dataset', static: 'paper',
  url: 'https://arxiv.org/abs/2012.05107', feed: FEED,
  terms: 'The authors publish the paper under the arXiv terms of use. https://arxiv.org/abs/2012.05107',
  headline: 'The source reports no overall score, so this is the plain mean of its 11 language Recall@10 scores.',
  parts: Object.fromEntries(languages.map((name) => [name, { name: name.toUpperCase(), group: 'Language' }])),
  async fetch() {
    return xtdRows(await paperHtml(FEED));
  },
};
export default board;
