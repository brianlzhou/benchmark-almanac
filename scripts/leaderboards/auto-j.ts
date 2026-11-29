// Auto-J: Generative Judge for Evaluating Alignment (ICLR 2024).
// Reads the pairwise judge leaderboard HTML table from https://gair-nlp.github.io/auto-j/.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { num, text } from '../lib/html.ts';

const FEED = 'https://gair-nlp.github.io/auto-j/';

const board: Leaderboard = {
  benchmark: 'auto-j',
  url: FEED,
  feed: FEED,
  aliases: {
    'LLaMA-2-70B-Chat': 'llama-2-70b',
    'LLaMA-2-13B-Chat': 'llama-2-13b',
  },
  terms: 'The GAIR-NLP Auto-J authors publish this leaderboard at https://gair-nlp.github.io/auto-j/.',
  headline: 'Human agreement (%) on pairwise response quality evaluation across 58 real-world scenarios.',
  stats: {
    consistency: { name: 'Order-swap consistency', unit: '%', better: 'higher', note: 'Share of pairs judged identically when response order is swapped.' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchText(FEED);
    const tbl = html.match(/<table[\s\S]*?<\/table>/i)?.[0];
    if (!tbl) throw new Error('Auto-J leaderboard table missing');
    const rows: LeaderboardRow[] = [];
    for (const tr of tbl.matchAll(/<tr[^>]*>([\s\S]*?)<\/tr>/gi)) {
      const cells = [...tr[1].matchAll(/<t[dh][^>]*>([\s\S]*?)<\/t[dh]>/gi)].map((c) => text(c[1]));
      if (cells.length < 6 || /Ranking/i.test(cells[0])) continue;
      const model = cells[1].replace(/\s*\(Ours\)\s*$/i, '').trim();
      const agreement = num(cells[4]);
      if (!model || agreement === undefined) continue;
      const metrics: Record<string, number> = {};
      const cons = num(cells[5]);
      if (cons !== undefined) metrics.consistency = cons;
      const mode = cells[2].trim();
      rows.push({
        model,
        score: agreement,
        setting: mode ? `${mode} evaluation` : undefined,
        metrics,
      });
    }
    if (rows.length < 10) throw new Error(`Auto-J expected at least 10 rows, got ${rows.length}`);
    return rows;
  },
};

export default board;
