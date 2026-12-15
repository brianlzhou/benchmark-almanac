import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { tables, num } from '../lib/html.ts';
import { cleanModelName, guardSnapshot, stripComments } from '../lib/boards/lb-w3-webb-utils.ts';

const URL = 'https://mmmr-benchmark.github.io/#leaderboard';
const FEED = 'https://mmmr-benchmark.github.io/';

const board: Leaderboard = {
  benchmark: 'mmlu-reason',
  url: URL,
  feed: FEED,
  terms: 'The benchmark authors publish this public leaderboard on GitHub Pages under their repository and site terms.',
  notModels: /^(?:Random Choice|Frequent Choice|Expert \(Human.*\))$/i,
  aliases: {
    'GPT-4 Vision': 'gpt-4v',
  },
  parts: {
    validation: { name: 'Validation (106)', group: 'Split' },
    logic: { name: 'Logic', group: 'Reasoning' },
    math: { name: 'Math', group: 'Reasoning' },
    space_time: { name: 'Space-Time', group: 'Reasoning' },
    code: { name: 'Code', group: 'Reasoning' },
    map: { name: 'Map', group: 'Reasoning' },
    science: { name: 'Science', group: 'Reasoning' },
  },
  async fetch() {
    const html = stripComments(await fetchText(FEED));
    const table = tables(html).find((t) => t[0]?.some((c) => /^Test\s*\(/i.test(c.text)));
    if (!table) throw new Error('MMLU-Reason leaderboard table not found');

    const rows: LeaderboardRow[] = [];
    for (const r of table.slice(1)) {
      if (r.length < 9) continue;
      const name = cleanModelName(r[0].text);
      const score = num(r[2]?.text);
      if (!name || score === undefined) continue;

      const metrics: Record<string, number> = {};
      const cols: [string, number][] = [
        ['validation', 1],
        ['logic', 3],
        ['math', 4],
        ['space_time', 5],
        ['code', 6],
        ['map', 7],
        ['science', 8],
      ];
      for (const [k, idx] of cols) {
        const v = num(r[idx]?.text);
        if (v !== undefined) metrics[k] = v;
      }

      const dual = name.match(/^Dual\s*\(([^+]+)\+([^)]+)\)$/i);
      if (dual) {
        const parts = [guardSnapshot(dual[1].trim()), guardSnapshot(dual[2].trim())];
        rows.push({
          model: name,
          models: parts,
          score,
          metrics,
        });
      } else {
        rows.push({
          model: guardSnapshot(name),
          score,
          metrics,
        });
      }
    }
    if (!rows.length) throw new Error('No MMLU-Reason rows parsed');
    return rows;
  },
};

export default board;
