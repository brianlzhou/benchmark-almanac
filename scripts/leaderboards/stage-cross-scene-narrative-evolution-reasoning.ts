// Table 3 evaluates five retrieval methods on the full Task II release.
// Appendix C.6.2 reports a separate full-screenplay run under the same scoring protocol.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { checkedArticle } from '../lib/boards/checked-arxiv-article.ts';
import { publishedRows } from '../lib/boards/published-arxiv.ts';

const feed = 'https://arxiv.org/html/2601.08510v9';
const board: Leaderboard = {
  benchmark: 'stage-cross-scene-narrative-evolution-reasoning', static: 'paper',
  url: 'https://arxiv.org/abs/2601.08510v9', feed,
  terms: 'The authors publish the results in the arXiv paper. https://arxiv.org/abs/2601.08510v9',
  stats: {
    passAt5: { name: 'Pass@5', unit: '%', better: 'higher', note: 'Percentage of questions with at least one correct answer among five generations.' },
    averageAccuracy: { name: 'Average accuracy', unit: '%', better: 'higher', note: 'Average correctness across five generations.' },
  },
  headline: 'Pass@5 on the original Task II release. Table 3 reports five retrieval methods. Appendix C.6.2 reports Kimi 2.6 with the full screenplay.',
  async fetch(): Promise<LeaderboardRow[]> {
    const article = await checkedArticle(feed, '7680e2fa011cf96fde3c47726dfa684e99c4060c0a0e1ccfd8c654838760e237');
    const rows = publishedRows(article, ['Hybrid RAG', 'PageIndex', 'A-RAG', 'GraphRAG', 'LightRAG'].map((harness, i) => ({
      anchor: 'S5.T3', digest: 'c2a843f77482fcfb82c7', figureDigest: 'a4326ca884379824cd28',
      model: 0, rows: [2, 3, 4, 5, 6, 7, 8, 9], harness, trialCount: 5,
      score: 2 * i + 1, metrics: { passAt5: 2 * i + 1, averageAccuracy: 2 * i + 2 },
    })));
    const full = article.match(/<p id="A3\.SS6\.SSS2\.p1\.1"[^>]*>Kimi 2\.6 [^<]*?It achieves ([\d.]+) Pass@5 and ([\d.]+) average accuracy,/);
    if (!full) throw new Error('Missing STAGE full-screenplay result');
    rows.push({ model: 'Kimi 2.6', setting: 'Full screenplay', score: Number(full[1]), trials: 5,
      metrics: { passAt5: Number(full[1]), averageAccuracy: Number(full[2]) } });
    return rows;
  },
};
export default board;
