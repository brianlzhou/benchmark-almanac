// Perplexity PPLX-Q2I: live SVG chart (NDCG@10 %) published in Perplexity's multimodal embeddings release post.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { text } from '../lib/html.ts';

const PAGE = 'https://www.perplexity.ai/hub/blog/multimodal-embeddings-beyond-a-single-vector';
const SVG = 'https://cdn.sanity.io/images/aqo64vfr/production/115d342ada1b60583daa064e69b2cc8aa63550f4-1280x720.svg';

const board: Leaderboard = {
  benchmark: 'pplx-q2i',
  static: 'paper',
  url: PAGE,
  feed: `${SVG} (PPLX-Q2I NDCG@10 column)`,
  terms: 'Public Perplexity research blog SVG chart. Benchmark Almanac credits Perplexity and links the source.',
  async fetch(): Promise<LeaderboardRow[]> {
    const svg = await fetchText(SVG);
    const nodes = [...svg.matchAll(/<text[^>]*>([\s\S]*?)<\/text>/gi)].map((m) => text(m[1])).filter(Boolean);
    const start = nodes.indexOf('PERPLEXITY.COM');
    const end = nodes.indexOf('MIRACL-Vision');
    if (start < 0 || end <= start) throw new Error('PPLX-Q2I SVG structure changed');
    const slice = nodes.slice(start + 1, end);
    const isNum = (s: string | undefined) => !!s && /^\d+(?:\.\d+)?$/.test(s.trim());
    const rows: LeaderboardRow[] = [];
    for (let i = 0; i < slice.length; ) {
      const model = slice[i];
      if (model && !isNum(model) && isNum(slice[i + 1]) && isNum(slice[i + 2])) {
        rows.push({ model, score: Number(slice[i + 2]) });
        i += 3;
      } else if (model && !isNum(model) && isNum(slice[i + 1])) {
        i += 2;
      } else {
        i += 1;
      }
    }
    if (!rows.length) throw new Error('PPLX-Q2I rows missing');
    return rows;
  },
};

export default board;
