import type { Leaderboard, LeaderboardRow } from './types.ts';
import { markdownTables } from '../lib/boards/github-markdown.ts';
import { fetchText } from '../lib/util.ts';

const repo = 'RZFan525/aggregation-as-retrieval';
const base = 'https://raw.githubusercontent.com/' + repo + '/HEAD/';
const feed = base + 'results/accuracy.md';
const header = 'Method|AIME24|AIME25|AIME26|HMMT24|HMMT25|Overall';
const variants = ['MV@8', 'ICA Full-CoT', 'Agentic', 'RAG-Qwen3Emb (m=16)', 'RAG-BM25 (m=16)'];
const depth = [4, 8, 32, 64, 128];
const board: Leaderboard = {
  benchmark: 'hmmt-2024',
  url: 'https://github.com/' + repo + '/blob/HEAD/results/accuracy.md',
  feed,
  host: 'Aggregation as Retrieval',
  terms: 'The researchers publish the results, sampling settings and evaluation protocol in their MIT-licensed project.',
  headline: 'Accuracy on all 30 February 2024 HMMT problems, with missing answers counted as wrong. Pass@1 uses eight samples per problem. Each aggregation system returns one answer from the same candidates.',
  harnesses: 'system',
  stats: Object.fromEntries(depth.map(m => ['bm25Top' + m, {
    name: 'BM25 with ' + m + ' retrieved steps', unit: '%', better: 'higher' as const,
    note: 'Depth sweep on the same candidate set. The main BM25 run retrieves 16 steps.',
  }])),
  async fetch(): Promise<LeaderboardRow[]> {
    const raw = await fetchText(feed);
    const doc = await fetchText(base + 'README.md');
    for (const marker of ['MathArena/hmmt_feb_2024', 'HMMT February 2024', 'in thinking mode',
      'Every accuracy divides by all 30 problems', 'temperature 1.0, top-p 0.95',
      'top-k 20, at most 32,768 new tokens', 'BM25 at the default depth', 'TOP_M=16',
      'Each method runs once per problem', 'Qwen3-Embedding-8B']) {
      if (!doc.includes(marker)) throw new Error('Changed HMMT protocol');
    }
    const sections = raw.trim().split(/^### /m).slice(1);
    if (sections.length !== 3) throw new Error('Unexpected model roster');
    const rows: LeaderboardRow[] = [];
    for (const [i, section] of sections.entries()) {
      const model = ['Qwen3.5-2B', 'Qwen3.5-4B', 'Qwen3.5-9B'][i];
      const revision = ['15852e8', '851bf6e', 'c202236'][i];
      if (!section.startsWith(model + ' (%)') || !doc.includes('Qwen/' + model + '\x60 | \x60' + revision)) {
        throw new Error('Unexpected model or revision');
      }
      const [table, extra] = markdownTables(section);
      if (extra || table?.length !== 13 || table[0].join('|') !== header) throw new Error('Changed HMMT results');
      const score = (method: string) => {
        const matches = table.filter(r => r[0] === method);
        const value = matches[0]?.[4];
        if (matches.length !== 1 || matches[0].length !== 7 || !/^\d+\.\d$/.test(value) || +value > 100) {
          throw new Error('Missing HMMT24 result for ' + method);
        }
        return +value;
      };
      const setting = 'Thinking, revision ' + revision + ', temperature 1, top-p 0.95, top-k 20, 32,768 output tokens per candidate';
      rows.push({ model, score: score('Pass@1'), trials: 8, setting: 'Pass@1, ' + setting });
      for (const harness of variants) {
        const metrics = harness === 'RAG-BM25 (m=16)' ? Object.fromEntries(depth.map(m =>
          ['bm25Top' + m, score('RAG-BM25 (m=' + m + ')')])) : undefined;
        // The embedding retriever is a second model in this system.
        const models = harness === 'RAG-Qwen3Emb (m=16)' ? [model, 'Qwen3-Embedding-8B'] : undefined;
        rows.push({ model, harness, models, score: score(harness), trials: 1, setting: '8 candidates, ' + setting, metrics });
      }
    }
    return rows;
  },
};
export default board;
