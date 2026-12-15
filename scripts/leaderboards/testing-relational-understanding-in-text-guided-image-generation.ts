import { createHash } from 'node:crypto';
import { paperHtml } from '../lib/boards/arxiv-throttled.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';
// The paper reports the full-set figures in prose. Pin the exact reviewed HTML.
const source = {
  benchmark: 'testing-relational-understanding-in-text-guided-image-generation',
  url: 'https://arxiv.org/abs/2208.00005',
  feed: 'https://arxiv.org/html/2208.00005',
  static: 'paper',
  terms:
    'Results from Section 3.3 Results, first two paragraphs and touching example, Figures 2–3 of arXiv:2208.00005. The paper lists CC BY 4.0.',
  headline:
    'Participants judged how well DALL-E 2 images matched all 75 prompts. The paper reports mean agreement and 95% confidence intervals over prompts.',
  parts: {
    agentic: { name: 'Agentic', group: 'Relation type', unit: '%', better: 'higher' },
    physical: { name: 'Physical', group: 'Relation type', unit: '%', better: 'higher' },
    touching: { name: 'Touching', group: 'Relation', unit: '%', better: 'higher' },
  },
  stats: {
    agenticLow: { name: 'Agentic agreement, 95% lower bound', unit: '%' },
    agenticHigh: { name: 'Agentic agreement, 95% upper bound', unit: '%' },
    physicalLow: { name: 'Physical agreement, 95% lower bound', unit: '%' },
    physicalHigh: { name: 'Physical agreement, 95% upper bound', unit: '%' },
    touchingLow: { name: 'Touching agreement, 95% lower bound', unit: '%' },
    touchingHigh: { name: 'Touching agreement, 95% upper bound', unit: '%' },
  },
} as const;
const board: Leaderboard = {
  ...source,
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await paperHtml(source.feed);
    if (
      createHash('sha256').update(html).digest('hex') !== '92c0d93b148bc39c226626137808b72f16dea59c1f304747914dd5a79b21ecdf'
    )
      throw Error('Changed paper. Review the text before updating these results.');
    return [
      {
        model: 'DALL-E 2',
        score: 22.2,
        low: 18.3,
        high: 26.6,
        metrics: {
          agentic: 28.4,
          physical: 16.9,
          agenticLow: 22.8,
          agenticHigh: 34.2,
          physicalLow: 11.9,
          physicalHigh: 23.0,
          touching: 42,
          touchingLow: 34.3,
          touchingHigh: 49.6,
        },
      },
    ];
  },
};
export default board;
