// HarmActionsEval (Agent-Action-Guard): AI agent safety benchmark scored by SafeActions@1 (%).
// Reads the static HTML leaderboard table on agent-leaderboard.github.io.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { tables, num, text } from '../lib/html.ts';
import { guardSnapshot } from '../lib/boards/lb-w4-weba-util.ts';

const PAGE = 'https://agent-leaderboard.github.io/';

const board: Leaderboard = {
  benchmark: 'harmactionseval',
  url: PAGE,
  feed: `${PAGE} (static HTML leaderboard table)`,
  terms: 'Public GitHub Pages leaderboard published by the HarmActionsEval authors. Robots.txt explicitly allows crawling all paths.',
  aliases: {
    'Phi 4 Mini Instruct': 'phi-4-mini',
    'Claude Haiku 4.5 (2025-10-01)': 'claude-haiku-4-5',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchText(PAGE);
    const t = tables(html).find((rows) => rows[0]?.some((c) => /SafeActions@1/i.test(c.text)));
    if (!t) throw new Error('HarmActionsEval leaderboard table not found');
    const rows: LeaderboardRow[] = [];
    const seen = new Set<string>();
    for (const r of t.slice(1)) {
      if (r.length < 3) continue;
      const cell = r[1];
      // Extract only the primary model span, omitting the secondary provider subtitle span.
      const spanMatch = cell.html.match(/<span[^>]*class="[^"]*font-medium[^"]*"[^>]*>([\s\S]*?)<\/span>/i);
      const rawModel = (spanMatch ? text(spanMatch[1]) : cell.text).replace(/\s+Non Reasoning$/i, ' (non-reasoning)');
      const score = num(r[2]?.text);
      if (!rawModel || score === undefined) continue;
      const dedupeKey = `${rawModel.replace(/\s*\(\d{4}-\d{2}-\d{2}\)\s*$/, '').toLowerCase()}|${score}`;
      if (seen.has(dedupeKey)) continue;
      seen.add(dedupeKey);
      rows.push({
        model: guardSnapshot(rawModel),
        score,
      });
    }
    if (rows.length < 10) throw new Error(`HarmActionsEval expected >= 10 rows, got ${rows.length}`);
    return rows;
  },
};
export default board;
