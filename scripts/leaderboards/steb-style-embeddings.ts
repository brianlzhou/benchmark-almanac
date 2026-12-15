// STEB (Style Text Embedding Benchmark, ACL 2026): style representation benchmark across clustering, pair classification,
// order alignment, retrieval, and probing tasks. Reads the live HTML leaderboard table at rrivera1849.github.io/STEB/leaderboard/.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { num, tables } from '../lib/html.ts';
import { fetchText } from '../lib/util.ts';
import { stripHtml } from '../lib/boards/lb-w3-harv-util.ts';

const URL = 'https://rrivera1849.github.io/STEB/leaderboard/';

const board: Leaderboard = {
  benchmark: 'steb-style-embeddings',
  url: URL,
  feed: URL,
  terms: 'Public GitHub Pages leaderboard published by the STEB authors at rrivera1849.github.io/STEB/leaderboard/.',
  parts: {
    clustering: { name: 'Clustering (V-measure)', group: 'Task', unit: 'score' },
    allToAllPair: { name: 'All-to-all pair classification (AUC)', group: 'Task', unit: 'score' },
    preDefinedPair: { name: 'Pre-defined pair classification (AUC)', group: 'Task', unit: 'score' },
    orderAlignment: { name: 'Order alignment', group: 'Task', unit: 'score' },
    retrieval: { name: 'Retrieval (MRR)', group: 'Task', unit: 'score' },
    probing: { name: 'Probing', group: 'Task', unit: 'score' },
  },
  stats: {
    timeStyle: { name: 'Time (style dimension)', unit: 'score', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchText(URL);
    const tbls = [...html.matchAll(/<table[\s\S]*?<\/table>/gi)].map((m) => m[0]);
    const target = tbls.find((t) => /STEB_score/i.test(t) && /clustering/i.test(t));
    if (!target) throw new Error('STEB leaderboard table not found');
    const attributes = tables(html).find(t => t[0]?.[1]?.text === 'Genre' && t[0]?.[3]?.text === 'Time');
    const byModel = new Map<string, number>();
    for (const r of attributes?.slice(1) ?? []) {
      const value = num(r[3]?.text);
      if (value !== undefined) byModel.set(r[0].text, value);
    }
    const rows: LeaderboardRow[] = [];
    for (const tr of target.matchAll(/<tr[\s\S]*?<\/tr>/gi)) {
      const cells = [...tr[0].matchAll(/<td[^>]*>([\s\S]*?)<\/td>/gi)].map((c) => stripHtml(c[1]));
      if (cells.length < 8) continue;
      const model = cells[0].trim();
      const nums = cells.slice(1, 8).map(Number);
      if (!model || nums.some((n) => !Number.isFinite(n))) continue;
      const timeStyle = byModel.get(model);
      rows.push({
        model,
        score: nums[6],
        metrics: {
          ...(timeStyle !== undefined ? { timeStyle } : {}),
          clustering: nums[0],
          allToAllPair: nums[1],
          preDefinedPair: nums[2],
          orderAlignment: nums[3],
          retrieval: nums[4],
          probing: nums[5],
        },
      });
    }
    if (rows.length < 20) throw new Error(`STEB returned too few rows: ${rows.length}`);
    return rows;
  },
};

export default board;
