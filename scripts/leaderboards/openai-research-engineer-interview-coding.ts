// OpenAI's fixed figures have printed bar labels. Hash the complete PDFs, including the legends.
// Each model uses its own post-mitigation or launch column. Later comparison bars can disagree.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { createHash } from 'node:crypto';
import { fetchBytes } from '../lib/util.ts';

const figures = {
  o1: {
    url: 'https://cdn.openai.com/o1-system-card-20241205.pdf',
    page: 35, sha256: '3ba7bdbe69e022f6be0527edbfe18ac1becdea48d5be9891ab764ff336c8a033',
  },
  o3mini: {
    url: 'https://cdn.openai.com/o3-mini-system-card-feb10.pdf',
    page: 26, sha256: '420c260d935429e38a31044b287378802218b6edcc5de72b66cca9346b0197fa',
  },
  gpt45: {
    url: 'https://cdn.openai.com/gpt-4-5-system-card-2272025.pdf',
    page: 19, sha256: 'f8fd0acc416faf11d15a36de01bd520f0aa90e2048018ee5098eb516c20446c8',
  },
  launch: {
    url: 'https://cdn.openai.com/pdf/2221c875-02dc-4789-800b-e7758f3722c1/o3-and-o4-mini-system-card.pdf',
    page: 24, sha256: '32d7ca19fff2ed0dc2d06f84e3143900bbd7898bb6f443c094477fb4ce0fc4ab',
  },
} as const;
const link = (id: keyof typeof figures) => figures[id].url + '#page=' + figures[id].page;
export default {
  benchmark: 'openai-research-engineer-interview-coding',
  url: link('launch'),
  feed: figures.launch.url,
  static: 'paper',
  host: 'OpenAI',
  terms: 'OpenAI publishes the interview comparisons in its system cards. Each result links to its printed figure.',
  headline: 'Pass@1 on 18 coding questions. The December o1 card also reports pass@128. The earlier pass@100 is a separate measure.',
  stats: { pass128: { name: 'Pass@128', unit: '%', better: 'higher' } },
  async fetch(): Promise<LeaderboardRow[]> {
    for (const { url, sha256 } of Object.values(figures)) {
      if (createHash('sha256').update(new Uint8Array(await fetchBytes(url))).digest('hex') !== sha256)
        throw new Error('Review changed interview figure in ' + url);
    }
    return [
      // §5.8.1, page 35. Blue is pass@1 and green is pass@128. Use bars 1, 3, 5 and 7.
      { model: 'GPT-4o (checkpoint unspecified)', score: 73, metrics: { pass128: 95 }, link: link('o1') },
      { model: 'o1-mini', setting: 'Post-mitigation', score: 83, metrics: { pass128: 100 }, link: link('o1') },
      { model: 'o1-preview', setting: 'Post-mitigation', score: 81, metrics: { pass128: 100 }, link: link('o1') },
      { model: 'o1', setting: 'Post-mitigation', score: 83, metrics: { pass128: 100 }, link: link('o1') },
      // Post-mitigation bars in the o3-mini and GPT-4.5 cards.
      { model: 'o3-mini', setting: 'Post-mitigation', score: 92, link: link('o3mini') },
      { model: 'GPT-4.5', setting: 'Post-mitigation', score: 79, link: link('gpt45') },
      // Figure 17, bars 8–9 and 12–13. Exclude helpful-only variants and the separate deep research product.
      { model: 'o3', setting: 'Launch candidate, no browsing', score: 97, link: link('launch') },
      { model: 'o3', setting: 'Launch candidate, browsing', score: 98, link: link('launch') },
      { model: 'o4-mini', setting: 'Launch candidate, no browsing', score: 98, link: link('launch') },
      { model: 'o4-mini', setting: 'Launch candidate, browsing', score: 99, link: link('launch') },
    ];
  },
} satisfies Leaderboard;
