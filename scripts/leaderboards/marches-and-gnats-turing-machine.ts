// Turing Machine Programming Benchmark (Marches & Gnats): models write Turing machine transition rules
// with up to five validator-feedback revisions per quest. Reads the static HTML table on mng.quest.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { num, tables } from '../lib/html.ts';
import { checkedRows, guardFrontierSnapshot } from '../lib/boards/lb-w4-webb-snapshot.ts';

const PAGE = 'https://mng.quest/leaderboard/ai';

const board: Leaderboard = {
  benchmark: 'marches-and-gnats-turing-machine',
  url: PAGE,
  feed: PAGE,
  terms: 'Published publicly on mng.quest with no robots.txt restrictions for reading leaderboard tables.',
  stats: {
    tries: { name: 'Average tries', unit: 'count', better: 'lower', note: 'Average revision attempts per solved quest.' },
    time: { name: 'Average time', unit: 'seconds', better: 'lower', note: 'Average wall-clock seconds per quest.' },
    stepsRank: { name: 'Steps rank', unit: 'score', better: 'lower', note: 'Average rank by machine execution step count.' },
    rulesRank: { name: 'Rules rank', unit: 'score', better: 'lower', note: 'Average rank by transition rule count.' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchText(PAGE);
    const table = tables(html).find((t) => t[0]?.some((c) => /solve rate/i.test(c.text)));
    if (!table) throw new Error('Marches & Gnats AI leaderboard table missing');
    const head = table[0].map((c) => c.text.toLowerCase());
    const mCol = head.findIndex((h) => h === 'model');
    const sCol = head.findIndex((h) => h.includes('solve rate'));
    const trCol = head.findIndex((h) => h === 'tries');
    const tmCol = head.findIndex((h) => h.startsWith('time'));
    const stCol = head.findIndex((h) => h.includes('steps'));
    const ruCol = head.findIndex((h) => h.includes('rules'));
    if (mCol < 0 || sCol < 0) throw new Error('Marches & Gnats columns missing');

    const rows: LeaderboardRow[] = [];
    for (const r of table.slice(1)) {
      const rawModel = r[mCol]?.text.trim();
      const score = num(r[sCol]?.text);
      if (!rawModel || score === undefined) continue;
      const metrics: Record<string, number> = {};
      const tries = trCol >= 0 ? num(r[trCol]?.text) : undefined;
      const time = tmCol >= 0 ? num(r[tmCol]?.text) : undefined;
      const stepsRank = stCol >= 0 ? num(r[stCol]?.text) : undefined;
      const rulesRank = ruCol >= 0 ? num(r[ruCol]?.text) : undefined;
      if (tries !== undefined) metrics.tries = tries;
      if (time !== undefined) metrics.time = time;
      if (stepsRank !== undefined) metrics.stepsRank = stepsRank;
      if (rulesRank !== undefined) metrics.rulesRank = rulesRank;
      rows.push({
        model: guardFrontierSnapshot(rawModel),
        score,
        metrics: Object.keys(metrics).length ? metrics : undefined,
      });
    }
    return checkedRows(rows, 5, 'Marches & Gnats');
  },
};

export default board;
