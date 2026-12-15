import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { tables, num } from '../lib/html.ts';
import { cleanModelName, guardSnapshot, isoDate, stripComments } from '../lib/boards/lb-w3-webb-utils.ts';

const URL = 'https://acechq.github.io/MMIQ-benchmark/#leaderboard';
const FEED = 'https://acechq.github.io/MMIQ-benchmark/';

const board: Leaderboard = {
  benchmark: 'mm-iq',
  url: URL,
  feed: FEED,
  terms: 'The benchmark authors publish this public leaderboard on GitHub Pages under their repository and site terms.',
  notModels: /^Human Performance/i,
  parts: {
    lo: { name: 'Logical Reasoning', group: 'Paradigm' },
    math: { name: 'Mathematical Reasoning', group: 'Paradigm' },
    g2d: { name: '2D Geometry', group: 'Paradigm' },
    g3d: { name: '3D Geometry', group: 'Paradigm' },
    vi: { name: 'Visual Identification', group: 'Paradigm' },
    tm: { name: 'Transformation Matching', group: 'Paradigm' },
    sr: { name: 'Spatial Reasoning', group: 'Paradigm' },
    co: { name: 'Combinatorial Reasoning', group: 'Paradigm' },
  },
  async fetch() {
    const html = stripComments(await fetchText(FEED));
    const table = tables(html).find((t) => t[0]?.some((c) => /^Mean$/i.test(c.text)));
    if (!table) throw new Error('MM-IQ leaderboard table not found');

    const rows: LeaderboardRow[] = [];
    for (const r of table.slice(1)) {
      if (r.length < 14) continue;
      const name = cleanModelName(r[1].text);
      const score = num(r[5]?.text);
      if (!name || score === undefined) continue;

      const metrics: Record<string, number> = {};
      const cols: [string, number][] = [
        ['lo', 6],
        ['math', 7],
        ['g2d', 8],
        ['g3d', 9],
        ['vi', 10],
        ['tm', 11],
        ['sr', 12],
        ['co', 13],
      ];
      for (const [k, idx] of cols) {
        const v = num(r[idx]?.text);
        if (v !== undefined) metrics[k] = v;
      }

      const typeText = r[2]?.text ?? '';
      const row: LeaderboardRow = {
        model: guardSnapshot(name),
        score,
        metrics,
      };
      const date = isoDate(r[4]?.text);
      if (date) row.date = date;
      if (/open-source/i.test(typeText)) row.open = true;
      else if (/proprietary/i.test(typeText)) row.open = false;
      rows.push(row);
    }
    if (!rows.length) throw new Error('No MM-IQ rows parsed');
    return rows;
  },
};

export default board;
