// Conversational Intelligence Challenge 2017 (ConvAI 2017, DeepPavlov and organizers).
// Static HTML results table on convai.io/2017/ listing final human-evaluated chatbot scores.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { num, tables } from '../lib/html.ts';

const URL = 'https://convai.io/2017/';

const board: Leaderboard = {
  benchmark: 'conversational-intelligence-challenge-2017',
  url: URL,
  feed: `${URL} (static HTML results table)`,
  terms: 'Public static competition results page published by DeepPavlov and the ConvAI organizers.',
  async fetch(): Promise<LeaderboardRow[]> {
    const t = tables(await fetchText(URL)).find(
      (rows) => rows[0]?.some((c) => /^BOT$/i.test(c.text)) && rows[0]?.some((c) => /FINAL SCORE/i.test(c.text)),
    );
    if (!t) throw new Error('ConvAI 2017 results table not found');
    const head = t[0].map((c) => c.text);
    const iBot = head.findIndex((h) => /^BOT$/i.test(h));
    const iScore = head.findIndex((h) => /FINAL SCORE/i.test(h));
    const rows: LeaderboardRow[] = [];
    for (const r of t.slice(1)) {
      const model = r[iBot]?.text.trim();
      const score = num(r[iScore]?.text);
      if (!model || score === undefined) continue;
      rows.push({ model, score, date: '2017-07-30' });
    }
    if (rows.length < 5) throw new Error(`ConvAI 2017 table has only ${rows.length} rows`);
    return rows;
  },
};

export default board;
