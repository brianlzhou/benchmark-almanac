import { publishedArxiv, publishedRows } from '../lib/boards/published-arxiv.ts';
import { paperHtml } from '../lib/boards/arxiv-throttled.ts';
import type { Leaderboard } from './types.ts';
const config: Parameters<typeof publishedArxiv>[0] = {
  benchmark: 'amazon-picking-challenge-2015',
  paper: '1601.05484',
  terms: 'Results from TABLE II of arXiv:1601.05484. The paper lists the arXiv.org perpetual non-exclusive license.',
  headline:
    'Table II reports final competition points for the 13 positive-scoring robot systems. Table III identifies each system by its team.',
  stats: {
    correct: { name: 'Correct picks', unit: 'count', better: 'higher' },
    wrong: { name: 'Wrong picks', unit: 'count', better: 'lower' },
    drops: { name: 'Drops', unit: 'count', better: 'lower' },
  },
  blocks: [
    {
      anchor: 'S2.T2',
      digest: 'ad7f0137f82b894f8cde',
      rows: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13],
      model: 0,
      score: 1,
      names: {
        '1': 'RBO (APC 2015 robot)',
        '2': 'MIT (APC 2015 robot)',
        '3': 'Grizzly (APC 2015 robot)',
        '4': 'NUS Smart Hand (APC 2015 robot)',
        '5': 'Z.U.N. (APC 2015 robot)',
        '6': 'C²M (APC 2015 robot)',
        '7': 'Rutgers U. Pracsys (APC 2015 robot)',
        '8': 'Team K (APC 2015 robot)',
        '9': 'Team Nanyang (APC 2015 robot)',
        '10': 'Team A.R. (APC 2015 robot)',
        '11': 'Georgia Tech (APC 2015 robot)',
        '12': 'Team Duke (APC 2015 robot)',
        '13': 'KTH/CVAP (APC 2015 robot)',
      },
      metrics: { correct: 2, wrong: 3, drops: 4 },
    },
  ],
};
const paper = publishedArxiv(config);
const board: Leaderboard = {
  ...paper,
  async fetch() {
    const html = await paperHtml(paper.feed);
    // The shared parser discards superscripts in names. Check them before using its grid.
    for (const label of [
      'C<sup id="S2.T2.1.7.1.1" class="ltx_sup">2</sup>M',
      'C<sup id="S3.T3.1.7.1.1" class="ltx_sup">2</sup>M',
    ])
      if (!html.includes(label)) throw Error('Changed paper identity');
    const rows = publishedRows(html, config.blocks);
    // The digest protects both the Team column and the order of the entries.
    const teams = [
      'RBO',
      'MIT',
      'Grizzly',
      'NUS Smart Hand',
      'Z.U.N.',
      'C²M',
      'Rutgers U. Pracsys',
      'Team K',
      'Team Nanyang',
      'Team A.R.',
      'Georgia Tech',
      'Team Duke',
      'KTH/CVAP',
    ];
    if (rows.length !== teams.length) throw Error('Changed team table');
    return rows.map((r, i) => {
      if (!r.model.startsWith(teams[i] + ' (')) throw Error('Team and entry disagree');
      return { ...r, submitter: teams[i] };
    });
  },
};
export default board;
