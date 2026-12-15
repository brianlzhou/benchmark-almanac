// The source reports no overall score. The headline is the plain mean of English and Multilingual scores, computed by this importer.
// Reads the Pangea project page table for xChatBench.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { num, tables } from '../lib/html.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';

const FEED = 'https://neulab.github.io/Pangea/';
const r2 = (v: number) => Math.round(v * 100) / 100;

const board: Leaderboard = {
  benchmark: 'xchatbench',
  url: FEED,
  feed: FEED,
  static: 'paper',
  terms: 'Public results published by the Pangea authors at neulab.github.io/Pangea.',
  aliases: {
    'Llava-1.5-7B': 'llava-v1-5-7b',
  },
  headline: 'The table reports English and Multilingual xChatBench scores separately, so this is the plain mean of both.',
  parts: {
    english: 'English',
    multilingual: 'Multilingual',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const t = tables(await fetchText(FEED))[0];
    if (!t) throw new Error('Pangea results table missing');
    const rows: LeaderboardRow[] = [];
    for (const r of t) {
      if (r.length !== 21 || /Δ/.test(r[0]?.text ?? '')) continue;
      const en = num(r[3]?.text);
      const multi = num(r[4]?.text);
      const model = r[0]?.text.trim();
      if (!model || en === undefined || multi === undefined) continue;
      rows.push({
        model,
        score: r2((en + multi) / 2),
        metrics: { english: en, multilingual: multi },
      });
    }
    return checked(rows, 5);
  },
};

export default board;
