// C-MTEB: Chinese Massive Text Embedding Benchmark (SIGIR 2024).
// Reads the Embedding leaderboard Markdown table from FlagOpen/FlagEmbedding research/C_MTEB/README.md.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { num } from '../lib/html.ts';

const FEED = 'https://raw.githubusercontent.com/FlagOpen/FlagEmbedding/master/research/C_MTEB/README.md';

function parseMdLink(cell: string): { text: string; link?: string } {
  const clean = cell.replace(/\*\*/g, '').trim();
  const m = clean.match(/^\[([^\]]+)\]\((https?:\/\/[^)]+)\)$/);
  if (m) return { text: m[1].trim(), link: m[2].trim() };
  return { text: clean };
}

const board: Leaderboard = {
  benchmark: 'c-mteb',
  url: 'https://github.com/FlagOpen/FlagEmbedding/tree/master/research/C_MTEB',
  feed: FEED,
  terms: 'The BAAI FlagEmbedding authors publish the C-MTEB leaderboard under the MIT license.',
  headline: 'Average score across 35 Chinese embedding datasets covering six task categories.',
  parts: {
    retrieval: { name: 'Retrieval', group: 'Task category', unit: 'score' },
    sts: { name: 'STS', group: 'Task category', unit: 'score' },
    pairClassification: { name: 'Pair classification', group: 'Task category', unit: 'score' },
    classification: { name: 'Classification', group: 'Task category', unit: 'score' },
    reranking: { name: 'Reranking', group: 'Task category', unit: 'score' },
    clustering: { name: 'Clustering', group: 'Task category', unit: 'score' },
  },
  stats: {
    embeddingDim: { name: 'Embedding dimension', unit: 'count' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const md = await fetchText(FEED);
    const lines = md.split('\n');
    const secStart = lines.findIndex((l) => /^###\s*2\.\s*Embedding/i.test(l));
    if (secStart === -1) throw new Error('C-MTEB Embedding section missing');
    const tblStart = lines.findIndex((l, i) => i > secStart && /\|\s*Model\s*\|\s*Embedding dimension/i.test(l));
    if (tblStart === -1) throw new Error('C-MTEB Embedding table header missing');

    const keys = ['retrieval', 'sts', 'pairClassification', 'classification', 'reranking', 'clustering'] as const;
    const rows: LeaderboardRow[] = [];
    for (let i = tblStart + 2; i < lines.length; i++) {
      const line = lines[i].trim();
      if (!line.startsWith('|')) break;
      const cells = line.split('|').slice(1, -1).map((c) => c.trim());
      if (cells.length < 9) continue;
      const { text: model, link } = parseMdLink(cells[0]);
      const avg = num(cells[2].replace(/\*\*/g, ''));
      if (!model || avg === undefined) continue;
      const metrics: Record<string, number> = {};
      const dim = num(cells[1]);
      if (dim !== undefined) metrics.embeddingDim = dim;
      keys.forEach((k, idx) => {
        const v = num(cells[3 + idx].replace(/\*\*/g, ''));
        if (v !== undefined) metrics[k] = v;
      });
      rows.push({ model, score: avg, link, metrics });
    }
    if (rows.length < 12) throw new Error(`C-MTEB expected at least 12 rows, got ${rows.length}`);
    return rows;
  },
};

export default board;
