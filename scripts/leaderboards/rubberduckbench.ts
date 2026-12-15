// RubberDuckBench: coding assistants answer 15 contextualized questions from real Java, Python, and C++ PRs.
// Reads the server-rendered HTML leaderboard table on cs.brynmawr.edu/RubberDuckBench/.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { num, tables } from '../lib/html.ts';
import { checkedRows, guardFrontierSnapshot } from '../lib/boards/lb-w4-webb-snapshot.ts';

const PAGE = 'https://cs.brynmawr.edu/RubberDuckBench/#leaderboard';
const FEED = 'https://cs.brynmawr.edu/RubberDuckBench/';

const board: Leaderboard = {
  benchmark: 'rubberduckbench',
  url: PAGE,
  feed: FEED,
  terms: 'Published publicly by Bryn Mawr College researchers with no robots.txt restrictions.',
  aliases: {
    'gpt-oss-20': 'gpt-oss-20b',
    'gpt-oss-120': 'gpt-oss-120b',
    'Llama3.3 70': 'llama-3-3-70b-instruct',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchText(FEED);
    const table = tables(html).find((t) => t[0]?.some((c) => /performance/i.test(c.text)) && t[0]?.some((c) => /^model$/i.test(c.text)));
    if (!table) throw new Error('RubberDuckBench leaderboard table missing');
    const head = table[0].map((c) => c.text.toLowerCase());
    const mCol = head.findIndex((h) => h === 'model');
    const sCol = head.findIndex((h) => h.includes('performance'));
    const cCol = head.findIndex((h) => h === 'cost');
    if (mCol < 0 || sCol < 0) throw new Error('RubberDuckBench Model or Performance column missing');

    const rows: LeaderboardRow[] = [];
    for (const r of table.slice(1)) {
      const rawModel = r[mCol]?.text.trim();
      const score = num(r[sCol]?.text);
      if (!rawModel || score === undefined) continue;
      const costText = cCol >= 0 ? r[cCol]?.text : undefined;
      const cost = costText && !/n\/a/i.test(costText) ? num(costText) : undefined;
      rows.push({
        model: guardFrontierSnapshot(rawModel),
        score,
        cost: cost !== undefined && cost > 0 ? cost : undefined,
      });
    }
    return checkedRows(rows, 15, 'RubberDuckBench');
  },
};

export default board;
