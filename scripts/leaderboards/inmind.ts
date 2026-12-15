// InMind: official leaderboard table on keep-it-inmind.github.io/leaderboard/ (CC BY 4.0).
// All runs use shared answer backbone GPT-5-mini paired with each memory system and embedding.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { num, tables } from '../lib/html.ts';

const URL = 'https://keep-it-inmind.github.io/leaderboard/';

const board: Leaderboard = {
  benchmark: 'inmind',
  url: URL,
  feed: URL,
  terms: 'Public leaderboard published by the InMind authors on GitHub Pages under the CC BY 4.0 license.',
  harnesses: 'system',
  verified: 'verified by the InMind team',
  stats: {
    direct_recall: { name: 'Direct recall (naive query)', unit: '%', better: 'higher' },
    target_recall: { name: 'Target recall (indirect context)', unit: '%', better: 'higher' },
  },
  async fetch() {
    const html = await fetchText(URL);
    const t = tables(html)[0];
    if (!t || t.length < 2) throw new Error('InMind: leaderboard table not found');

    const rows: LeaderboardRow[] = [];
    for (const r of t.slice(1)) {
      if (r.length < 5) continue;
      const cell = r[1].text;
      // Format: "pd-memory/combined ( pplx-embed-v1-0.6b ) Memory system ..."
      const m = cell.match(/^(.+?)\s*\(\s*([^)]+?)\s*\)/);
      if (!m) continue;
      const system = m[1].trim();
      const embedding = m[2].trim();
      const direct = num(r[2].text);
      const target = num(r[3].text);
      const app = num(r[4].text);
      if (app === undefined) continue;
      const metrics: Record<string, number> = {};
      if (direct !== undefined) metrics.direct_recall = direct;
      if (target !== undefined) metrics.target_recall = target;
      const isNeuralEmbed = !/^bm25$/i.test(embedding);
      rows.push({
        model: 'GPT-5-mini',
        harness: `${system} (${embedding})`,
        ...(isNeuralEmbed ? { models: ['GPT-5-mini', embedding] } : {}),
        verified: /Team verified/i.test(cell),
        score: app,
        metrics,
      });
    }
    if (!rows.length) throw new Error('InMind: no valid rows');
    return rows;
  },
};

export default board;
