import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { tables, num } from '../lib/html.ts';
import { cleanModelName, guardSnapshot, stripComments } from '../lib/boards/lb-w3-webb-utils.ts';

const URL = 'https://yan98.github.io/ProBench/index.html#leaderboard';
const FEED = 'https://yan98.github.io/ProBench/index.html';

const board: Leaderboard = {
  benchmark: 'probench-multimodal',
  url: URL,
  feed: FEED,
  terms: 'The benchmark authors publish this public leaderboard on GitHub Pages under their repository and site terms.',
  aliases: {
    'claude-3-5-sonnet-20241022': 'claude-3-5-sonnet-october-2024',
    'Pixtral-Large-Instruct-2411': 'pixtral-large',
    'Pixtral-12B-2409': 'pixtral-12b',
    'llava-onevision-qwen2-72b-ov': 'llava-onevision-72b',
  },
  parts: {
    sci: { name: 'Science', group: 'Domain' },
    cd: { name: 'Coding', group: 'Domain' },
    cw: { name: 'Creative Writing', group: 'Domain' },
    ie: { name: 'Information Extraction', group: 'Domain' },
    perc: { name: 'Perception', group: 'Domain' },
    knowl: { name: 'Knowledge', group: 'Domain' },
    arts: { name: 'Arts', group: 'Domain' },
    plan: { name: 'Planning', group: 'Domain' },
    math: { name: 'Math', group: 'Domain' },
    mt: { name: 'Multi-Turn', group: 'Domain' },
    multilingual: { name: 'Multilingual', group: 'Subset' },
    multi_image: { name: 'Multi-Image', group: 'Subset' },
  },
  stats: {
    win_rate: { name: 'Win Rate', unit: '%', better: 'higher' },
  },
  async fetch() {
    const html = stripComments(await fetchText(FEED));
    const allTables = tables(html);
    if (allTables.length < 3) throw new Error(`Expected 3 ProBench tables, found ${allTables.length}`);

    const subsetElo = (t: ReturnType<typeof tables>[number]) => {
      const m = new Map<string, number>();
      for (const r of t.slice(1)) {
        if (r.length < 12) continue;
        const name = cleanModelName(r[1].text);
        const elo = num(r[r.length - 1]?.text);
        if (name && elo !== undefined) m.set(name, elo);
      }
      return m;
    };

    const mlMap = subsetElo(allTables[1]);
    const miMap = subsetElo(allTables[2]);

    const rows: LeaderboardRow[] = [];
    for (const r of allTables[0].slice(1)) {
      if (r.length < 17) continue;
      const rawName = cleanModelName(r[1].text);
      const elo = num(r[16]?.text);
      if (!rawName || elo === undefined) continue;

      const metrics: Record<string, number> = {};
      const cols: [string, number][] = [
        ['sci', 3],
        ['cd', 4],
        ['cw', 5],
        ['ie', 6],
        ['perc', 7],
        ['knowl', 8],
        ['arts', 9],
        ['plan', 10],
        ['math', 11],
        ['mt', 12],
        ['win_rate', 15],
      ];
      for (const [k, idx] of cols) {
        const v = num(r[idx]?.text);
        if (v !== undefined) metrics[k] = v;
      }
      if (mlMap.has(rawName)) metrics.multilingual = mlMap.get(rawName)!;
      if (miMap.has(rawName)) metrics.multi_image = miMap.get(rawName)!;

      const row: LeaderboardRow = {
        model: guardSnapshot(rawName),
        score: elo,
        metrics,
      };
      const tok = num(r[13]?.text);
      if (tok !== undefined) row.tokens = tok;
      const ci = r[14]?.text.match(/\(\s*(-?\d+(?:\.\d+)?)\s*,\s*(-?\d+(?:\.\d+)?)\s*\)/);
      if (ci) {
        const lo = Number(ci[1]);
        const hi = Number(ci[2]);
        if (lo !== 0 || hi !== 0) {
          row.low = elo + lo;
          row.high = elo + hi;
        }
      }
      const openText = r[2]?.text ?? '';
      if (/^yes$/i.test(openText)) row.open = true;
      else if (/^no$/i.test(openText)) row.open = false;
      rows.push(row);
    }
    if (!rows.length) throw new Error('No ProBench rows parsed');
    return rows;
  },
};

export default board;
