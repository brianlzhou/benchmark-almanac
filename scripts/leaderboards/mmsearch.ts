// MMSearch: multimodal search engine evaluation for LMMs across end-to-end, requery, rerank, and summarize tasks.
// Reads the static HTML leaderboard table on https://mmsearch.github.io/ (fixing the missing opening <tr> on Rank 1).
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { num, tables } from '../lib/html.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';

const PAGE = 'https://mmsearch.github.io/';

const board: Leaderboard = {
  benchmark: 'mmsearch',
  static: 'paper',
  url: PAGE,
  feed: PAGE,
  terms: 'Published by the MMSearch authors on mmsearch.github.io; source attribution applies.',
  aliases: {
    Idefics3: 'idefics3-8b-llama3',
  },
  parts: {
    allNews: { name: 'News (All)', group: 'Domain' },
    allKnowledge: { name: 'Knowledge (All)', group: 'Domain' },
    endToEnd: { name: 'End-to-end', group: 'Task' },
    requery: { name: 'Requery', group: 'Task' },
    rerank: { name: 'Rerank', group: 'Task' },
    summarize: { name: 'Summarize', group: 'Task' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const rawHtml = await fetchText(PAGE);
    // The static page omits the opening <tr> immediately after <tbody> before Rank 1 (GPT-4o).
    const html = rawHtml.replace(/<tbody>\s*<td\b/i, '<tbody><tr><td');
    const t = tables(html).find((tbl) => tbl[0]?.some((c) => /^End-to-end$/i.test(c.text)));
    if (!t) throw new Error('MMSearch results table not found');

    const rows: LeaderboardRow[] = [];
    for (const r of t.slice(2)) {
      if (r.length < 18) continue;
      const rawModel = r[1]?.text.replace(/[🥇🥈🥉]/g, '').trim();
      if (!rawModel || /^Human$/i.test(rawModel)) continue;
      const score = num(r[3]?.text);
      if (score === undefined) continue;
      const dateRaw = r[2]?.text.trim();
      const date = /^\d{4}-\d\d$/.test(dateRaw) ? `${dateRaw}-01` : undefined;
      const metrics: Record<string, number> = {};
      const map: [string, number][] = [
        ['allNews', 4],
        ['allKnowledge', 5],
        ['endToEnd', 6],
        ['requery', 9],
        ['rerank', 12],
        ['summarize', 15],
      ];
      for (const [k, idx] of map) {
        const v = num(r[idx]?.text);
        if (v !== undefined) metrics[k] = v;
      }
      rows.push({
        model: rawModel,
        score,
        date,
        metrics: Object.keys(metrics).length ? metrics : undefined,
      });
    }
    return checked(rows, 15);
  },
};

export default board;
