import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { tables, num } from '../lib/html.ts';
import { cleanModelName, guardSnapshot, stripComments } from '../lib/boards/lb-w3-webb-utils.ts';

const URL = 'https://videoniah.github.io';
const FEED = 'https://videoniah.github.io/';

const board: Leaderboard = {
  benchmark: 'vnbench',
  url: URL,
  feed: FEED,
  terms: 'The benchmark authors publish this public leaderboard on GitHub Pages under their repository and site terms.',
  parts: {
    retrieval: { name: 'Retrieval', group: 'Task' },
    ordering: { name: 'Ordering', group: 'Task' },
    counting: { name: 'Counting', group: 'Task' },
  },
  async fetch() {
    const html = stripComments(await fetchText(FEED));
    const table = tables(html).find((t) => t[0]?.some((c) => /^Retrieval$/i.test(c.text)) && t[0]?.some((c) => /^Overall$/i.test(c.text)));
    if (!table) throw new Error('VNBench leaderboard table not found');

    const rows: LeaderboardRow[] = [];
    for (const r of table.slice(2)) {
      if (r.length < 14) continue;
      const name = cleanModelName(r[0].text);
      const score = num(r[13]?.text);
      if (!name || score === undefined) continue;

      const metrics: Record<string, number> = {};
      const retrieval = num(r[4]?.text);
      const ordering = num(r[8]?.text);
      const counting = num(r[12]?.text);
      if (retrieval !== undefined) metrics.retrieval = retrieval;
      if (ordering !== undefined) metrics.ordering = ordering;
      if (counting !== undefined) metrics.counting = counting;

      rows.push({
        model: guardSnapshot(name),
        score,
        metrics,
      });
    }
    if (!rows.length) throw new Error('No VNBench rows parsed');
    return rows;
  },
};

export default board;
