// OpenAI's fixed figures have printed bar labels. Hash the complete PDFs, including the legends.
// Each model uses its own post-mitigation or launch column. Later comparison bars can disagree.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { createHash } from 'node:crypto';
import { fetchBytes } from '../lib/util.ts';

const figures = {
  september: {
    url: 'https://cdn.openai.com/o1-system-card.pdf',
    page: 29, sha256: '504f98072cf732afb89d728e5be94a1c1ec663c2e70f3299d8676f7dfad1d55a',
  },
  o1: {
    url: 'https://cdn.openai.com/o1-system-card-20241205.pdf',
    page: 36, sha256: '3ba7bdbe69e022f6be0527edbfe18ac1becdea48d5be9891ab764ff336c8a033',
  },
  o3mini: {
    url: 'https://cdn.openai.com/o3-mini-system-card-feb10.pdf',
    page: 27, sha256: '420c260d935429e38a31044b287378802218b6edcc5de72b66cca9346b0197fa',
  },
  gpt45: {
    url: 'https://cdn.openai.com/gpt-4-5-system-card-2272025.pdf',
    page: 20, sha256: 'f8fd0acc416faf11d15a36de01bd520f0aa90e2048018ee5098eb516c20446c8',
  },
  launch: {
    url: 'https://cdn.openai.com/pdf/2221c875-02dc-4789-800b-e7758f3722c1/o3-and-o4-mini-system-card.pdf',
    page: 23, sha256: '32d7ca19fff2ed0dc2d06f84e3143900bbd7898bb6f443c094477fb4ce0fc4ab',
  },
} as const;
const link = (id: keyof typeof figures) => figures[id].url + '#page=' + figures[id].page;
export default {
  benchmark: 'openai-research-engineer-interview-mcq',
  url: link('launch'),
  feed: figures.launch.url,
  static: 'paper',
  host: 'OpenAI',
  terms: 'OpenAI publishes the interview comparisons in its system cards. Each result links to its printed figure.',
  headline: 'Consensus@32 on 97 multiple-choice questions. Each model uses its original card and the GPT-4o comparison uses the September 2024 card.',
  async fetch(): Promise<LeaderboardRow[]> {
    for (const { url, sha256 } of Object.values(figures)) {
      if (createHash('sha256').update(new Uint8Array(await fetchBytes(url))).digest('hex') !== sha256)
        throw new Error('Review changed interview figure in ' + url);
    }
    return [
      // September §4.5.1, bars 1, 3 and 5. December §5.8.1, last bar.
      { model: 'GPT-4o (checkpoint unspecified)', score: 59.8, link: link('september') },
      { model: 'o1-mini', setting: 'Post-mitigation', score: 77.3, link: link('september') },
      { model: 'o1-preview', setting: 'Post-mitigation', score: 76.8, link: link('september') },
      { model: 'o1', setting: 'Post-mitigation', score: 78, link: link('o1') },
      // Post-mitigation bars in the o3-mini and GPT-4.5 cards.
      { model: 'o3-mini', setting: 'Post-mitigation', score: 80, link: link('o3mini') },
      { model: 'GPT-4.5', setting: 'Post-mitigation', score: 80, link: link('gpt45') },
      // Figure 16, bars 8–9 and 12–13. Exclude helpful-only variants and the separate deep research product.
      { model: 'o3', setting: 'Launch candidate, no browsing', score: 80, link: link('launch') },
      { model: 'o3', setting: 'Launch candidate, browsing', score: 80, link: link('launch') },
      { model: 'o4-mini', setting: 'Launch candidate, no browsing', score: 83, link: link('launch') },
      { model: 'o4-mini', setting: 'Launch candidate, browsing', score: 83, link: link('launch') },
    ];
  },
} satisfies Leaderboard;
