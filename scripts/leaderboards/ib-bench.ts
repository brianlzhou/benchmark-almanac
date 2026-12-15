// IB-bench: investment banking analyst multimodal financial workflow benchmark (33 public tasks).
// Reads the server-rendered HTML leaderboard table on ib-bench.com.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { tables, num, text } from '../lib/html.ts';
import { guardSnapshot } from '../lib/boards/lb-w4-weba-util.ts';

const PAGE = 'https://ib-bench.com/';

const board: Leaderboard = {
  benchmark: 'ib-bench',
  url: PAGE,
  feed: `${PAGE} (server-rendered HTML leaderboard table)`,
  terms: 'Public benchmark leaderboard on ib-bench.com. Robots.txt allows crawling all paths with Content-Signal search=yes and use=reference.',
  parts: {
    easy: { name: 'Easy', group: 'Difficulty', unit: '%', better: 'higher' },
    medium: { name: 'Medium', group: 'Difficulty', unit: '%', better: 'higher' },
    hard: { name: 'Hard', group: 'Difficulty', unit: '%', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchText(PAGE);
    const t = tables(html).find((rows) => rows[0]?.some((c) => /Overall/i.test(c.text)) && rows[0]?.some((c) => /Easy/i.test(c.text)));
    if (!t) throw new Error('IB-bench leaderboard table not found');
    const rows: LeaderboardRow[] = [];
    for (const r of t.slice(1)) {
      if (r.length < 7) continue;
      const modelCell = r[1];
      const linkMatch = modelCell.html.match(/<a[^>]+href="([^"]+)"[^>]*>([\s\S]*?)<\/a>/i);
      const rawModel = linkMatch ? text(linkMatch[2]) : modelCell.text;
      const overall = num(r[6]?.text);
      if (!rawModel || overall === undefined) continue;
      const metrics: Record<string, number> = {};
      const easy = num(r[3]?.text);
      const medium = num(r[4]?.text);
      const hard = num(r[5]?.text);
      if (easy !== undefined) metrics.easy = easy;
      if (medium !== undefined) metrics.medium = medium;
      if (hard !== undefined) metrics.hard = hard;
      rows.push({
        model: guardSnapshot(rawModel),
        score: overall,
        link: linkMatch?.[1] ? new URL(linkMatch[1], PAGE).href : undefined,
        metrics,
      });
    }
    if (rows.length < 4) throw new Error(`IB-bench expected >= 4 rows, got ${rows.length}`);
    return rows;
  },
};
export default board;
