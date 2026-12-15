import { publishedArxiv, publishedRows } from '../lib/boards/published-arxiv.ts';
import { paperHtml } from '../lib/boards/arxiv-throttled.ts';
import type { Leaderboard } from './types.ts';
const config: Parameters<typeof publishedArxiv>[0] = {
  benchmark: 'unrestricted-adversarial-attacks-on-imagenet-competition',
  paper: '2110.09903',
  terms: 'Results from Table 1 of arXiv:2110.09903. The paper lists the arXiv.org perpetual non-exclusive license.',
  headline:
    'Table 1 ranks five team entries by final points from human review. The first two stages report separate success rates and objective scores.',
  stats: {
    stage1ASR: { name: 'Stage I success rate', unit: '%', better: 'higher' },
    stage1Score: { name: 'Stage I objective score', unit: 'score', better: 'higher' },
    stage2ASR: { name: 'Stage II success rate', unit: '%', better: 'higher' },
    stage2Score: { name: 'Stage II objective score', unit: 'score', better: 'higher' },
  },
  blocks: [
    {
      anchor: 'S4.T1',
      digest: 'bdfeca677cfb9f9de1bd',
      rows: [2, 3, 4, 5, 6],
      model: 0,
      score: 5,
      names: {
        '2': 'AdvRandom (ImageNet 2021 entry)',
        '3': 'GoodAdv (ImageNet 2021 entry)',
        '4': 'DemiguiseWoo (ImageNet 2021 entry)',
        '5': 'Advers (ImageNet 2021 entry)',
        '6': 'fangzheng00 (ImageNet 2021 entry)',
      },
      metrics: { stage1ASR: 1, stage1Score: 2, stage2ASR: 3, stage2Score: 4 },
    },
  ],
};
const paper = publishedArxiv(config);
const board: Leaderboard = {
  ...paper,
  async fetch() {
    const html = await paperHtml(paper.feed);
    const rows = publishedRows(html, config.blocks);
    // The digest protects both the Team column and the order of the entries.
    const teams = ['AdvRandom', 'GoodAdv', 'DemiguiseWoo', 'Advers', 'fangzheng00'];
    if (rows.length !== teams.length) throw Error('Changed team table');
    return rows.map((r, i) => {
      if (!r.model.startsWith(teams[i] + ' (')) throw Error('Team and entry disagree');
      return { ...r, submitter: teams[i] };
    });
  },
};
export default board;
