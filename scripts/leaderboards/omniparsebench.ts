// Only the first All rows table compares parsers under one grader. The authors
// publish pending regrades and parsers without layout output separately.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { markdownTables } from '../lib/boards/github-markdown.ts';

// Later editions regrade the benchmark and omit the refusal column.
const revision = '9f8843b21e81a685ad5fbd73bea98f5e43719784';
const FEED = 'https://raw.githubusercontent.com/datalab-to/omni_parse_bench/' + revision + '/docs/leaderboard.md';
const header = 'parser|weights|parameters|headline|text|tables|layout|USD / 1,000 pages|refused pages';

function percent(cell: string): number {
  if (!/^\d+(?:\.\d+)?$/.test(cell) || Number(cell) > 100) throw new Error('Invalid Omni Parse Bench percentage');
  return Number(cell);
}

export function omniRows(md: string): { rows: LeaderboardRow[]; version: string } {
  const pieces = md.split(/^## All rows\s*$/m);
  if (pieces.length !== 2) throw new Error('Missing or repeated Omni Parse Bench All rows section');
  const main = pieces[1].split(/^#{1,3} /m)[0];
  const version = main.match(/Scores use omni-parse-bench (\d+\.\d+\.\d+)\b/)?.[1];
  const tables = markdownTables(main);
  if (!version || tables.length !== 1 || tables[0][0]?.join('|') !== header || tables[0].length < 43) {
    throw new Error('Review the Omni Parse Bench grading scope or columns');
  }
  const names = new Set<string>();
  const rows = tables[0].slice(1).map((cells): LeaderboardRow => {
    const [name, weights, size, score, text, tables, layout, price, refused] = cells;
    const model = name.replace(/\s*[†‡]+$/, '').trim();
    const params = size.match(/^(\d+(?:\.\d+)?)([MB])$/);
    const perK = price.match(/^≈?\$(\d+(?:\.\d+)?)(?: ‡)?$/);
    if (cells.length !== 9 || !model || name.includes('§') || names.has(model) || !['open', 'closed'].includes(weights) ||
        (!params && size !== '—') || (!perK && price !== '—') || !/^(?:\d+|—)$/.test(refused)) {
      throw new Error('Review the Omni Parse Bench row for ' + name);
    }
    names.add(model);
    return {
      model, score: percent(score), open: weights === 'open',
      params: params ? Number(params[1]) / (params[2] === 'M' ? 1000 : 1) : undefined,
      cost: perK ? Number(perK[1]) / 1000 : undefined,
      metrics: { text: percent(text), tables: percent(tables), layout: percent(layout),
        ...(refused === '—' ? {} : { refusals: Number(refused) }) },
    };
  });
  return { rows, version };
}

const board: Leaderboard = {
  benchmark: 'omniparsebench',
  headlineFromFeed: true,
  parts: {
    text: { name: 'Text', group: 'Category' },
    tables: { name: 'Tables', group: 'Category' },
    layout: { name: 'Layout', group: 'Category' },
  },
  url: 'https://github.com/datalab-to/omni_parse_bench/blob/' + revision + '/docs/leaderboard.md',
  feed: FEED + ' (All rows table, headline)',
  terms: 'Leaderboard table in the datalab-to/omni_parse_bench repository (code Apache-2.0), reading only the published numbers.',
  stats: {
    refusals: { name: 'Refused pages', unit: 'count', better: 'lower', note: 'Pages where the provider refused a required output. A blank means the authors did not measure refusals.' },
  },
  async fetch() {
    const source = await fetchText(FEED);
    const { rows, version } = omniRows(source);
    if (version !== '1.10.6' || rows.length !== 42 || !/dataset revision c7afc687911f/.test(source))
      throw new Error('Review the archived Omni Parse Bench edition');
    board.headline = 'Omni Parse Bench ' + version + ' excludes parsers awaiting regrading or missing layout output. Gemini 4 scores and costs include retries on failed pages.';
    return rows;
  },
};
export default board;
