// CHARM: official reasoning leaderboard table on opendatalab.github.io/CHARM/leaderboard.html.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { num, tables } from '../lib/html.ts';
import { cleanModel, guardSnapshot, round } from '../lib/boards/lb-w3-weba-util.ts';

const URL = 'https://opendatalab.github.io/CHARM/leaderboard.html';

const board: Leaderboard = {
  benchmark: 'charm-chinese',
  url: URL,
  feed: URL,
  terms: 'Public leaderboard published by the CHARM authors on GitHub Pages. Retain attribution and follow upstream repository terms.',
  headline: 'Mean of the Chinese and Global commonsense domain averages.',
  aliases: {
    'GPT-3.5-0125': 'gpt-3-5-turbo-jan-2024',
    'GPT-4o-240513': 'gpt-4o-may-2024',
  },
  parts: {
    chinese: { name: 'Chinese commonsense', group: 'Domain' },
    global: { name: 'Global commonsense', group: 'Domain' },
  },
  async fetch() {
    const html = await fetchText(URL);
    const t = tables(html)[0];
    if (!t || t.length < 3) throw new Error('CHARM: leaderboard table not found');

    const rows: LeaderboardRow[] = [];
    for (const r of t.slice(2)) {
      if (r.length < 17) continue;
      const raw = cleanModel(r[0].text);
      const cnAvg = num(r[8].text);
      const glAvg = num(r[16].text);
      if (!raw || cnAvg === undefined || glAvg === undefined) continue;
      rows.push({
        model: guardSnapshot(raw),
        score: round((cnAvg + glAvg) / 2),
        metrics: { chinese: cnAvg, global: glAvg },
      });
    }
    if (!rows.length) throw new Error('CHARM: no rows parsed');
    return rows;
  },
};

export default board;
