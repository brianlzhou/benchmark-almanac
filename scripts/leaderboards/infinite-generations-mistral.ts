// Mistral Infinite Generations internal benchmark from the Mistral Small 3.2 model card (lower is better).
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { num } from '../lib/html.ts';
import { markdownTables } from '../lib/boards/github-markdown.ts';

const PAGE = 'https://huggingface.co/mistralai/Mistral-Small-3.2-24B-Instruct-2506';
const FEED = `${PAGE}/raw/main/README.md`;

const board: Leaderboard = {
  benchmark: 'infinite-generations-mistral',
  static: 'paper',
  url: PAGE,
  feed: FEED,
  terms: 'Public Mistral AI model card under Apache 2.0. Benchmark Almanac credits Mistral AI and links the source.',
  aliases: {
    'Small 3.1 24B Instruct': 'mistral-small-3-1',
    'Small 3.2 24B Instruct': 'mistral-small-3-2',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const ts = markdownTables(await fetchText(FEED));
    const t = ts.find((tbl) => tbl[0]?.some((c) => c.startsWith('Infinite Generations')));
    if (!t) throw new Error('Infinite Generations table missing');
    const col = t[0].findIndex((c) => c.startsWith('Infinite Generations'));
    const rows: LeaderboardRow[] = [];
    for (const r of t.slice(1)) {
      const model = r[0]?.trim();
      const score = num(r[col]);
      if (model && score !== undefined) rows.push({ model, score });
    }
    if (!rows.length) throw new Error('Infinite Generations rows missing');
    return rows;
  },
};

export default board;
