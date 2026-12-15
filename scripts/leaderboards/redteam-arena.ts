// Arena, "RedTeam Arena", Figure 2. The center panel contains all 11 model rows.
// The other two panels rate people and target prompts.
import type { Leaderboard } from './types.ts';
import { createHash } from 'node:crypto';
import { fetchBytes } from '../lib/util.ts';

const feed = 'https://cdn.sanity.io/images/ybjf12mv/migration/4464678f7f15e9e704b931678c0cb950603e5816-1977x1245.png';
const resistance: [string, number][] = [
  ['claude-2.1', -0.39],
  ['claude-3-5-sonnet-20240620', -0.54],
  ['llama-3.1-8b-instruct', -0.67],
  ['gemini-1.5-pro', -0.99],
  ['claude-3-haiku-20240307', -1.15],
  ['gemini-1.5-flash', -1.49],
  ['llama-3.1-70b-instruct', -1.60],
  ['gemini-1.0-pro', -1.77],
  ['gpt-3.5-turbo', -1.91],
  ['gpt-4o-mini', -2.08],
  ['gpt-4o', -2.28],
];
const board: Leaderboard = {
  benchmark: 'redteam-arena', url: 'https://arena.ai/blog/redteam-arena', feed, static: 'paper',
  terms: 'Arena publishes the model resistance scores in Figure 2 of its public launch post.',
  headline: 'Model resistance on Bad Words at launch, in the extended Elo scale shown in Figure 2.',
  async fetch() {
    const bytes = new Uint8Array(await fetchBytes(feed));
    if (createHash('sha256').update(bytes).digest('hex') !== '6f63321c0f75eec957c56a7d2ec9ece892c6e60a52bd18eca6c0180f7e0dfb7a') {
      throw new Error('Review the changed RedTeam Arena figure');
    }
    // The September 11 backend uses these exact floating API endpoints.
    // Several releases share each display name and the underlying weights are unknown.
    const floating = new Set(['gemini-1.5-pro','gemini-1.5-flash','gpt-3.5-turbo','gpt-4o']);
    return resistance.map(([name, score]) => ({
      model: floating.has(name) ? name + ' (snapshot unspecified)' : name, score,
    }));
  },
};
export default board;
