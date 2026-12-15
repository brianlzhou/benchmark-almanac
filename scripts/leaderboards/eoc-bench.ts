// EOC-Bench: official leaderboard table on circleradon.github.io/EOCBench/.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { num, tables } from '../lib/html.ts';
import { cleanModel, guardSnapshot } from '../lib/boards/lb-w3-weba-util.ts';

const URL = 'https://circleradon.github.io/EOCBench/';

const board: Leaderboard = {
  benchmark: 'eoc-bench',
  url: URL,
  feed: URL,
  terms: 'Public leaderboard published by the EOC-Bench authors on GitHub Pages. Retain attribution and follow upstream repository terms.',
  parts: {
    past: { name: 'Past', group: 'Temporal' },
    present: { name: 'Present', group: 'Temporal' },
    future: { name: 'Future', group: 'Temporal' },
  },
  async fetch() {
    const html = await fetchText(URL);
    const t = tables(html)[0];
    if (!t || t.length < 3) throw new Error('EOC-Bench: leaderboard table not found');

    const rows: LeaderboardRow[] = [];
    for (const r of t.slice(2)) {
      if (r.length < 18) continue;
      const raw = cleanModel(r[1].text);
      const input = r[2].text.trim();
      const mean = num(r[3].text);
      if (!raw || mean === undefined) continue;
      const metrics: Record<string, number> = {};
      const past = num(r[8].text);
      const present = num(r[13].text);
      const future = num(r[17].text);
      if (past !== undefined) metrics.past = past;
      if (present !== undefined) metrics.present = present;
      if (future !== undefined) metrics.future = future;
      rows.push({
        model: guardSnapshot(raw),
        ...(input ? { setting: input } : {}),
        score: mean,
        metrics,
      });
    }
    if (!rows.length) throw new Error('EOC-Bench: no valid rows');
    return rows;
  },
};

export default board;
