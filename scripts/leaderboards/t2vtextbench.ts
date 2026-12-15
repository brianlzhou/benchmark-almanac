import { publishedArxiv, publishedRows, publishedTables } from '../lib/boards/published-arxiv.ts';
import { paperHtml } from '../lib/boards/arxiv-throttled.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const config: Parameters<typeof publishedArxiv>[0] = {
  benchmark: 't2vtextbench',
  paper: '2505.04946',
  terms: 'Results from Tables 1–3 of arXiv:2505.04946. The paper lists CC BY 4.0.',
  headline:
    'Table 2 gives the mean human text-quality rating on a zero-to-one scale shown as a percentage. Table 3 supplies dollar costs per prompt for matching models with unambiguous per-prompt prices. SD Video lacks the multilingual prompts. Table 1 gives weights and model sizes. The Pika version there differs from Table 2.',
  costPer: 'task',
  parts: {
    stepwise: { name: 'Stepwise', unit: '%', better: 'higher' },
    appWebUI: { name: 'App/Web UI', unit: '%', better: 'higher' },
    digitalMoments: { name: 'Digital Moments', unit: '%', better: 'higher' },
    cinematic: { name: 'Cinematic', unit: '%', better: 'higher' },
    math: { name: 'Math', unit: '%', better: 'higher' },
    multilingual: { name: 'Multilingual', unit: '%', better: 'higher' },
  },
  stats: {
    totalCost: { name: 'Total cost', unit: 'usd', better: 'lower' },
    pricingPrompts: { name: 'Pricing table · Prompts', unit: 'count' },
    pricingScore: {
      name: 'Pricing table · Average score',
      unit: '%',
      better: 'higher',
      note: 'Table 3 reports a separate average from the category results in Table 2.',
    },
    starredTotal: {
      name: 'Pricing table · Starred total',
      unit: 'usd',
      note: 'Table 3 marks this dollar figure with an asterisk. The table does not give a per-prompt basis for the charge.',
    },
    starredAverage: {
      name: 'Pricing table · Starred average',
      unit: 'usd',
      note: 'The authors mark this amount with an asterisk. It is separate from task cost.',
    },
  },
  blocks: [
    {
      anchor: 'S4.T2',
      digest: 'a005b2e42ec5dd1fd40d',
      rows: [1, 2, 4, 5, 8],
      model: 0,
      score: [7, 100],
      figureDigest: '3d072b2e4806e8545490',
      metrics: {
        stepwise: [1, 100],
        appWebUI: [2, 100],
        digitalMoments: [3, 100],
        cinematic: [4, 100],
        math: [5, 100],
        multilingual: [6, 100],
      },
      supplements: [
        {
          anchor: 'S4.T3',
          digest: 'ef8eda243ab7f465cce2',
          rows: [1, 2, 4, 5, 7],
          model: 0,
          metrics: { totalCost: 2, pricingPrompts: 1, pricingScore: [4, 100] },
          cost: 3,
          figureDigest: 'b195e5d231a23901f219',
        },
      ],
    },
    {
      anchor: 'S4.T2',
      digest: 'a005b2e42ec5dd1fd40d',
      rows: [3],
      model: 0,
      score: [7, 100],
      figureDigest: '3d072b2e4806e8545490',
      metrics: {
        stepwise: [1, 100],
        appWebUI: [2, 100],
        digitalMoments: [3, 100],
        cinematic: [4, 100],
        math: [5, 100],
        multilingual: [6, 100],
      },
      supplements: [
        {
          anchor: 'S4.T3',
          digest: 'ef8eda243ab7f465cce2',
          figureDigest: 'b195e5d231a23901f219',
          rows: [3],
          model: 0,
          metrics: { pricingPrompts: 1, pricingScore: [4, 100], starredTotal: 2, starredAverage: 3 },
        },
      ],
    },
    {
      anchor: 'S4.T2',
      digest: 'a005b2e42ec5dd1fd40d',
      rows: [6],
      model: 0,
      score: [7, 100],
      figureDigest: '3d072b2e4806e8545490',
      metrics: {
        stepwise: [1, 100],
        appWebUI: [2, 100],
        digitalMoments: [3, 100],
        cinematic: [4, 100],
        math: [5, 100],
        multilingual: [6, 100],
      },
      supplements: [
        {
          anchor: 'S4.T3',
          digest: 'ef8eda243ab7f465cce2',
          figureDigest: 'b195e5d231a23901f219',
          rows: [9],
          model: 0,
          metrics: { pricingPrompts: 1, pricingScore: [4, 100] },
        },
      ],
    },
    {
      anchor: 'S4.T2',
      digest: 'a005b2e42ec5dd1fd40d',
      rows: [9],
      model: 0,
      score: [7, 100],
      figureDigest: '3d072b2e4806e8545490',
      metrics: {
        stepwise: [1, 100],
        appWebUI: [2, 100],
        digitalMoments: [3, 100],
        cinematic: [4, 100],
        math: [5, 100],
        multilingual: [6, 100],
      },
    },
    {
      anchor: 'S4.T2',
      digest: 'a005b2e42ec5dd1fd40d',
      rows: [10],
      model: 0,
      score: [7, 100],
      figureDigest: '3d072b2e4806e8545490',
      metrics: {
        stepwise: [1, 100],
        appWebUI: [2, 100],
        digitalMoments: [3, 100],
        cinematic: [4, 100],
        math: [5, 100],
        multilingual: [6, 100],
      },
      supplements: [
        {
          anchor: 'S4.T3',
          digest: 'ef8eda243ab7f465cce2',
          figureDigest: 'b195e5d231a23901f219',
          rows: [6],
          model: 0,
          metrics: { pricingPrompts: 1, pricingScore: [4, 100], starredTotal: 2, starredAverage: 3 },
        },
      ],
    },
  ],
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

    const overview = grid('S3.T1', 'd704c3d6209e46805f6e', 'c45c2a938df59a87c6d3').slice(1);
    for (const row of rows) {
      // Table 1 and Table 3 say Pika 2.2. The benchmark scores use Pika 2.1.
      if (row.model === 'Pika 2.1') continue;
      const matches = overview.filter((r) => r[0] === row.model);
      if (matches.length !== 1) throw new Error('Review Table 1 model');
      const [, , , size, availability] = matches[0];
      if (availability !== 'Yes' && availability !== 'No') throw new Error('Review Open flag');
      row.open = availability === 'Yes';
      if (size === 'N/A') continue;
      const m = size.match(/^(\d+(?:\.\d+)?)B$/);
      if (!m) throw new Error('Review Table 1 parameter count');
      row.params = Number(m[1]);
    }

    return rows;
  },
} satisfies Leaderboard;
