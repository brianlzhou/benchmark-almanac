// UEval (Princeton): unified multimodal generation of interleaved image and text responses across 8 tasks.
// Reads the live leaderboard Markdown table in the official MIT repository zlab-princeton/UEval.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { num } from '../lib/html.ts';
import { markdownTables } from '../lib/boards/github-markdown.ts';
import { checkedRows, guardFrontierSnapshot } from '../lib/boards/lb-w4-webb-snapshot.ts';

const PAGE = 'https://ueval.me/';
const FEED = 'https://raw.githubusercontent.com/zlab-princeton/UEval/main/README.md';

const TASKS: [string, string, string][] = [
  ['Space', 'space', 'Space'],
  ['Textbook', 'textbook', 'Textbook'],
  ['Diagram', 'diagram', 'Diagram'],
  ['Paper', 'paper', 'Paper'],
  ['Art', 'art', 'Art'],
  ['Life', 'life', 'Life'],
  ['Tech', 'tech', 'Tech'],
  ['Exercise', 'exercise', 'Exercise'],
];

const board: Leaderboard = {
  benchmark: 'ueval-multimodal',
  url: PAGE,
  feed: FEED,
  terms: 'Published publicly under the MIT license in zlab-princeton/UEval.',
  notModels: /^reference$/i,
  parts: Object.fromEntries(TASKS.map(([, k, name]) => [k, { name, group: 'Task', unit: '%' }])),
  async fetch(): Promise<LeaderboardRow[]> {
    const md = await fetchText(FEED);
    const table = markdownTables(md).find((t) => t[0]?.[0] === 'Model' && t[0]?.includes('Space') && t[0]?.includes('Avg'));
    if (!table) throw new Error('UEval leaderboard table missing');
    const head = table[0];
    const avgCol = head.indexOf('Avg');

    const rows: LeaderboardRow[] = [];
    for (const r of table.slice(1)) {
      const rawModel = r[0]?.replace(/[*]/g, '').trim();
      const score = num(r[avgCol]);
      if (!rawModel || score === undefined) continue;
      const metrics: Record<string, number> = {};
      for (const [colName, key] of TASKS) {
        const idx = head.indexOf(colName);
        const v = idx >= 0 ? num(r[idx]) : undefined;
        if (v !== undefined) metrics[key] = v;
      }
      rows.push({
        model: guardFrontierSnapshot(rawModel),
        score,
        metrics: Object.keys(metrics).length ? metrics : undefined,
      });
    }
    return checkedRows(rows, 5, 'UEval');
  },
};

export default board;
