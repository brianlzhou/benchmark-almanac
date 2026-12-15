// OpenAI Internal computer use safety benchmark: Alignment table in the GPT-6 Astra announcement (lower is better).
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { openaiHtml, OPENAI_TERMS } from '../lib/boards/openai.ts';
import { tables, num } from '../lib/html.ts';

const PAGE = 'https://openai.com/index/gpt-6-astra/';

const board: Leaderboard = {
  benchmark: 'internal-computer-use-safety-openai',
  static: 'paper',
  url: PAGE,
  feed: `${PAGE} (Alignment comparison table)`,
  terms: OPENAI_TERMS,
  async fetch(): Promise<LeaderboardRow[]> {
    const all = tables(await openaiHtml(PAGE));
    const t = all.find((tbl) => tbl.some((r) => r[0]?.text.startsWith('Internal computer use safety benchmark')));
    if (!t) throw new Error('Internal computer use safety table missing');
    const headers = t[0].map((c) => c.text.replace(/\u2011/g, '-').trim());
    const rows: LeaderboardRow[] = [];
    for (const r of t.slice(1)) {
      const label = r[0]?.text ?? '';
      let setting: string | undefined;
      if (label === 'Internal computer use safety benchmark (lower is better)') setting = undefined;
      else if (label === 'Internal computer use safety benchmark, w/ AutoReview (lower is better)') setting = 'with AutoReview';
      else continue;
      for (let i = 1; i < r.length; i++) {
        const model = headers[i];
        const score = num(r[i]?.text);
        if (model && score !== undefined) rows.push({ model, score, setting });
      }
    }
    if (!rows.length) throw new Error('Internal computer use safety rows missing');
    return rows;
  },
};

export default board;
