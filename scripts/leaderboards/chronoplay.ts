// ChronoPlay: official leaderboard JSON at hly1998.github.io/ChronoPlay/leaderboard.json.
// Computes Total Score using the site's exact formula: R = (recall+f1+ndcg)/3, G = 0.75*correctness + 0.25*faithfulness,
// Total = (0.25*R + 0.75*G) * 100.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchJson } from '../lib/util.ts';
import { guardSnapshot, round } from '../lib/boards/lb-w3-weba-util.ts';

const URL = 'https://hly1998.github.io/ChronoPlay/';
const FEED = 'https://hly1998.github.io/ChronoPlay/leaderboard.json';

interface GameMetrics {
  topk?: number;
  recall: number;
  f1: number;
  ndcg: number;
  correctness: number;
  faithfulness: number;
}
interface ChronoEntry {
  system_name: string;
  games?: Record<string, GameMetrics>;
  average?: GameMetrics;
}

function calc(m: GameMetrics) {
  const r = (m.recall + m.f1 + m.ndcg) / 3;
  const g = m.correctness * 0.75 + m.faithfulness * 0.25;
  return { r: round(r * 100), g: round(g * 100), total: round((r * 0.25 + g * 0.75) * 100) };
}

const board: Leaderboard = {
  benchmark: 'chronoplay',
  url: URL,
  feed: FEED,
  harnesses: 'system',
  reference: ['BM25'],
  terms: 'Public leaderboard JSON published by the ChronoPlay authors on GitHub Pages. Retain attribution and follow upstream repository terms.',
  parts: {
    dune: { name: 'Dune', group: 'Game' },
    dying_light_2: { name: 'Dying Light 2', group: 'Game' },
    pubg_mobile: { name: 'PUBG Mobile', group: 'Game' },
  },
  stats: {
    retrieval: { name: 'Retrieval score', unit: '%', better: 'higher' },
    generation: { name: 'Generation score', unit: '%', better: 'higher' },
    recall: { name: 'Recall', unit: '%', better: 'higher' },
    f1: { name: 'F1', unit: '%', better: 'higher' },
    ndcg: { name: 'NDCG', unit: '%', better: 'higher' },
    correctness: { name: 'Correctness', unit: '%', better: 'higher' },
    faithfulness: { name: 'Faithfulness', unit: '%', better: 'higher' },
  },
  async fetch() {
    const data = await fetchJson<ChronoEntry[]>(FEED);
    if (!Array.isArray(data) || !data.length) throw new Error('ChronoPlay: empty leaderboard.json');
    const rows: LeaderboardRow[] = [];
    for (const e of data) {
      if (!e.system_name || !e.average) continue;
      const plus = e.system_name.indexOf('+');
      const retriever = plus > 0 ? e.system_name.slice(0, plus).trim() : undefined;
      const rawModel = plus > 0 ? e.system_name.slice(plus + 1).trim() : e.system_name.trim();
      const harness = retriever === 'bm25' ? 'BM25' : retriever;
      const avg = calc(e.average);
      const metrics: Record<string, number> = {
        retrieval: avg.r,
        generation: avg.g,
        recall: round(e.average.recall * 100),
        f1: round(e.average.f1 * 100),
        ndcg: round(e.average.ndcg * 100),
        correctness: round(e.average.correctness * 100),
        faithfulness: round(e.average.faithfulness * 100),
      };
      for (const g of ['dune', 'dying_light_2', 'pubg_mobile'] as const) {
        if (e.games?.[g]) metrics[g] = calc(e.games[g]).total;
      }
      const model = guardSnapshot(rawModel);
      const isNeuralRetriever = Boolean(retriever && !/^bm25$/i.test(retriever));
      rows.push({
        model,
        ...(harness ? { harness } : {}),
        ...(isNeuralRetriever && retriever ? { models: [model, retriever] } : {}),
        score: avg.total,
        metrics,
      });
    }
    if (!rows.length) throw new Error('ChronoPlay: no valid rows');
    return rows;
  },
};

export default board;
