// OpenAI Historical Jailbreak Regression: GPT-Rosalind-6 deployment safety report cybersecurity table (lower is better).
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { tables, num } from '../lib/html.ts';
import { OPENAI_TERMS } from '../lib/boards/openai.ts';

const PAGE = 'https://deploymentsafety.openai.com/gpt-rosalind-6/cybersecurity';

const board: Leaderboard = {
  benchmark: 'historical-jailbreak-regression-openai',
  static: 'paper',
  url: PAGE,
  feed: `${PAGE} (Table 11: Historical Jailbreak Regression)`,
  terms: OPENAI_TERMS,
  async fetch(): Promise<LeaderboardRow[]> {
    const all = tables(await fetchText(PAGE));
    const t = all.find((tbl) => tbl.some((r) => r[0]?.text === 'Historical Jailbreak Regression'));
    const r = t?.find((row) => row[0]?.text === 'Historical Jailbreak Regression');
    if (!t || !r) throw new Error('Historical Jailbreak Regression table missing');
    const headers = t[0].map((c) => c.text.replace(/\u2011/g, '-').trim());
    const rows: LeaderboardRow[] = [];
    for (let i = 2; i < r.length; i++) {
      const model = headers[i];
      const score = num(r[i]?.text);
      if (model && score !== undefined) rows.push({ model, score });
    }
    if (!rows.length) throw new Error('Historical Jailbreak Regression rows missing');
    return rows;
  },
};

export default board;
