// CoREB (hq-bench): multitask code retrieval benchmark with graded relevance judgments.
// Reads the held-out contamination-controlled test release (data-version="v202603") from the main HTML table
// on hq-bench.github.io/coreb-page/, keeping Overall query-weighted nDCG@10 as the headline score and per-task
// nDCG@10 and Recall@10 in parts and stats.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { num, text } from '../lib/html.ts';
import { guardSnapshot } from '../lib/boards/lb-w4-weba-util.ts';

const PAGE = 'https://hq-bench.github.io/coreb-page/';

const board: Leaderboard = {
  benchmark: 'coreb',
  url: PAGE,
  feed: `${PAGE} (v202603 test split rows in #main-table)`,
  terms: 'Public GitHub Pages leaderboard published by the CoREB authors. Robots.txt returns 404 and the site states no separate reuse restriction.',
  aliases: {
    'GemEmb-2': 'gemini-embedding-2',
    'Qwen3-Emb-4B': 'qwen3-embedding-4b',
    'Qwen3-Emb-8B': 'qwen3-embedding-8b',
    'Qwen3-Emb-0.6B': 'qwen3-embedding-0-6b',
  },
  parts: {
    t2cNdcg: { name: 'Text-to-Code nDCG@10', group: 'Task', unit: 'score', better: 'higher' },
    c2tNdcg: { name: 'Code-to-Text nDCG@10', group: 'Task', unit: 'score', better: 'higher' },
    c2cNdcg: { name: 'Code-to-Code nDCG@10', group: 'Task', unit: 'score', better: 'higher' },
  },
  stats: {
    overallRecall: { name: 'Overall Recall@10', unit: 'score', better: 'higher' },
    t2cRecall: { name: 'Text-to-Code Recall@10', unit: 'score', better: 'higher' },
    c2tRecall: { name: 'Code-to-Text Recall@10', unit: 'score', better: 'higher' },
    c2cRecall: { name: 'Code-to-Code Recall@10', unit: 'score', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchText(PAGE);
    const tableMatch = html.match(/<table[^>]*id="main-table"[^>]*>([\s\S]*?)<\/table>/i);
    if (!tableMatch) throw new Error('CoREB #main-table not found');
    const rows: LeaderboardRow[] = [];
    for (const tr of tableMatch[1].matchAll(/<tr\b([^>]*)>([\s\S]*?)<\/tr>/gi)) {
      if (!/data-version="v202603"/i.test(tr[1])) continue;
      const cells = [...tr[2].matchAll(/<td\b[^>]*>([\s\S]*?)<\/td>/gi)].map((c) => text(c[1]));
      if (cells.length < 10) continue;
      const model = guardSnapshot(cells[0]);
      const t2cNdcg = num(cells[2]);
      const t2cRecall = num(cells[3]);
      const c2tNdcg = num(cells[4]);
      const c2tRecall = num(cells[5]);
      const c2cNdcg = num(cells[6]);
      const c2cRecall = num(cells[7]);
      const overallNdcg = num(cells[8]);
      const overallRecall = num(cells[9]);
      if (!model || overallNdcg === undefined) continue;
      const metrics: Record<string, number> = {};
      if (t2cNdcg !== undefined) metrics.t2cNdcg = t2cNdcg;
      if (c2tNdcg !== undefined) metrics.c2tNdcg = c2tNdcg;
      if (c2cNdcg !== undefined) metrics.c2cNdcg = c2cNdcg;
      if (overallRecall !== undefined) metrics.overallRecall = overallRecall;
      if (t2cRecall !== undefined) metrics.t2cRecall = t2cRecall;
      if (c2tRecall !== undefined) metrics.c2tRecall = c2tRecall;
      if (c2cRecall !== undefined) metrics.c2cRecall = c2cRecall;
      const open = cells[1]?.toUpperCase() === 'CLOSED' ? false : cells[1] ? true : undefined;
      rows.push({
        model,
        score: overallNdcg,
        open,
        metrics,
      });
    }
    if (rows.length < 8) throw new Error(`CoREB v202603 expected >= 8 rows, got ${rows.length}`);
    return rows;
  },
};
export default board;
