// BFSI-Bench (GroundTruth): agents find and apply Indian financial regulations, with one shared web search tool.
// Reads the results table on the benchmark page: accuracy on 200 questions, mean searches and cost for each question.
// The earlier 190-question evaluation without tools has its own results on Hugging Face and is not read here.
import { fetchText } from '../lib/util.ts';
import { num, tables } from '../lib/html.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const PAGE = 'https://www.ground-truth.in/benchmarks/bfsi-bench/';

const board: Leaderboard = {
  benchmark: 'bfsi-bench',
  url: `${PAGE}#results`,
  feed: PAGE,
  terms:
    'GroundTruth’s robots.txt allows all crawlers and signals search and AI answer use. The page licenses the benchmark under CC BY 4.0.',
  stats: {
    searches: { name: 'Mean searches per question', unit: 'count' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchText(PAGE);
    const table = tables(html).find((t) => {
      const head = t[0]?.map((c) => c.text) ?? [];
      return head.includes('Model') && head.includes('Accuracy') && head.some((h) => /^Cost per question/.test(h));
    });
    if (!table) throw new Error('BFSI-Bench: the results table is missing');
    const head = table[0].map((c) => c.text);
    const at = (re: RegExp) => head.findIndex((h) => re.test(h));
    const [model, accuracy, searches, cost] = [at(/^Model$/), at(/^Accuracy$/), at(/^Mean searches/), at(/^Cost per question \(USD\)/)];
    const rows: LeaderboardRow[] = [];
    for (const cells of table.slice(1)) {
      const name = cells[model]?.text;
      const score = num(cells[accuracy]?.text);
      if (!name || score === undefined) continue;
      const n = searches >= 0 ? num(cells[searches]?.text) : undefined;
      const usd = cost >= 0 ? num(cells[cost]?.text) : undefined;
      rows.push({
        model: name,
        score,
        ...(usd !== undefined ? { cost: usd } : {}),
        ...(n !== undefined ? { metrics: { searches: n } } : {}),
      });
    }
    if (rows.length < 5) throw new Error(`BFSI-Bench: only ${rows.length} rows in the results table`);
    return rows;
  },
};

export default board;
