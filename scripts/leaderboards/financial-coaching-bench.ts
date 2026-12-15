// Financial Coaching Bench: Vals AI runs the board. Read with the shared Vals reader: accuracy with its interval, cost per test,
// latency and output tokens where the page gives them.
import { bodyHooks } from '../lib/util.ts';
import { num, tables } from '../lib/html.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { valsRows, valsPage, VALS_STATS, VALS_TERMS, VALS_ALIASES } from './vals-index.ts';

const SLUG = 'financial-coaching-bench';
const board: Leaderboard = {
  benchmark: 'financial-coaching-bench',
  url: valsPage(SLUG),
  feed: `${valsPage(SLUG)} (the page's results table, through the shared Vals reader)`,
  terms: VALS_TERMS,
  parts: {
    length_controlled: { name: 'Length-controlled', group: 'Task' },
    elicitation: { name: 'Elicitation', group: 'Task' },
  },
  stats: VALS_STATS,
  aliases: VALS_ALIASES,
  async fetch() {
    // Reuse the server-rendered table from the shared reader, even without chart data.
    let html = '';
    const capture = (url: string, body: string) => { if (url === valsPage(SLUG)) html = body; };
    bodyHooks.push(capture);
    let rows: LeaderboardRow[];
    try {
      rows = await valsRows(SLUG, { tasks: { length_controlled: 'length_controlled', elicitation: 'elicitation' } });
    } finally {
      const at = bodyHooks.indexOf(capture);
      if (at >= 0) bodyHooks.splice(at, 1);
    }
    const [table] = tables(html);
    const col = (label: string) => table[0].findIndex(c => c.text === label);
    const model = col('Model'), score = col('Accuracy'), duration = col('Duration / Test');
    if (Math.min(model, score, duration) < 0) throw new Error('Missing Vals columns');
    const seconds = new Map<string, number>();
    for (const r of table.slice(1)) {
      const href = r[model].html.match(/href="\/models\/([^"#]+)"/)?.[1];
      if (!href) continue;
      const key = JSON.stringify(['https://www.vals.ai/models/' + href, num(r[score].text)]);
      const text = r[duration].text;
      const m = text.match(/^(?:(\d+)h)?(?:(\d+)m)?(?:(\d+(?:\.\d+)?)s)?$/);
      if (!text || !m) continue;
      if (seconds.has(key)) throw new Error('Ambiguous Vals duration');
      seconds.set(key, 3600 * Number(m[1] ?? 0) + 60 * Number(m[2] ?? 0) + Number(m[3] ?? 0));
    }
    for (const row of rows) {
      const value = seconds.get(JSON.stringify([row.link, row.score]));
      if (value !== undefined) (row.metrics ??= {}).latency ??= value;
    }
    if (rows.length < 3) throw new Error(`Financial Coaching Bench: ${rows.length} models, expected at least 3`);
    return rows;
  },
};
export default board;
