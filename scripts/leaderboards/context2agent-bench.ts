// Context2Agent Bench (Observe.AI, arXiv:2611.40555): building and updating customer-support agents from company docs.
// Reads the live SSR builder-model table on c2abench.com (robots.txt allows /).
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { num, tables } from '../lib/html.ts';

const URL = 'https://c2abench.com/';

const board: Leaderboard = {
  benchmark: 'context2agent-bench',
  url: URL,
  feed: URL,
  terms: 'Observe.AI publishes the Context2Agent Bench leaderboard publicly on c2abench.com and robots.txt allows /.',
  headline: 'Deterministic pass rate across builder models on the Redwood Inference live leaderboard table.',
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchText(URL);
    const tbl = tables(html).find(
      (t) => t[0]?.length >= 2 && /Builder model/i.test(t[0][0].text) && /Pass rate/i.test(t[0][1].text),
    );
    if (!tbl) throw new Error('Context2Agent Bench builder-model table not found');
    const rows: LeaderboardRow[] = [];
    for (const r of tbl.slice(1)) {
      const model = r[0]?.text.trim();
      const score = num(r[1]?.text);
      if (!model || score === undefined) continue;
      rows.push({ model, score });
    }
    if (rows.length < 5) throw new Error(`Context2Agent Bench returned only ${rows.length} rows`);
    return rows;
  },
};

export default board;
