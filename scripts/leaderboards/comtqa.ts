// The LaTeXML grid omits these results. Verify the entire reviewed HTML before replaying them.
import { createHash } from 'node:crypto';
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperHtml } from '../lib/boards/arxiv-throttled.ts';
const board: Leaderboard = {
  ...{
    benchmark: 'comtqa',
    url: 'https://arxiv.org/abs/2406.01326',
    feed: 'https://arxiv.org/html/2406.01326',
    terms: 'Results from Table 8 of arXiv:2406.01326. The paper lists arXiv.org perpetual non-exclusive license.',
    static: 'paper',
    headline:
      'Table 8 reports ComTQA accuracy (%) across 9,070 visual table questions. Four rows use the authors’ checkpoint or API evaluation.',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await paperHtml(board.feed);
    if (
      createHash('sha256').update(html).digest('hex') !== 'bfedfcd386efc454484ffde2be64acc8e724f3e3aac324846472c41b64323dee'
    )
      throw Error('Paper changed. Review the published results again.');
    return [
      { model: 'TextMonkey', score: 13.9, setting: 'Input size 896' },
      { model: 'DocOwl 1.5', score: 18.5, setting: 'Input size 1,344' },
      { model: 'GPT4V', score: 27.2, setting: 'Input size 645' },
      { model: 'Gemini Pro (TabPedia, snapshot unspecified)', score: 29.3, setting: 'Input size 659' },
      { model: 'TabPedia', score: 53.5, setting: 'Input size 2,560' },
    ];
  },
};
export default board;
