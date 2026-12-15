// Table 5 evaluates the full test set. The six sampled runs in Table 6
// have their own task table, outside the headline rankings.
import type { BoardPart, Leaderboard, LeaderboardRow } from './types.ts';
import { paperHtml, PAPER_TERMS } from '../lib/boards/arxiv-throttled.ts';
import { grid, paperTables, checked } from '../lib/boards/arxiv-span-tables.ts';
import { text } from '../lib/html.ts';

const url = 'https://arxiv.org/html/2504.00487';
const tasks = [
  ['aqCount', 'Audio QA', 'Counting'],
  ['aqCompare', 'Audio QA', 'Comparison'],
  ['vqCount', 'Visual QA', 'Counting'],
  ['vqLocation', 'Visual QA', 'Location'],
  ['avExist', 'AVQA', 'Existence'],
  ['avLocation', 'AVQA', 'Location'],
  ['avCount', 'AVQA', 'Counting'],
  ['avCompare', 'AVQA', 'Comparison'],
  ['avTime', 'AVQA', 'Temporal'],
];
const parts: Record<string, BoardPart> = {};
for (const [key, group, label] of tasks) {
  for (const subset of ['Head', 'Tail']) {
    parts[key + subset] = { group, name: label + ' (' + subset.toLowerCase() + ')' };
  }
}
const fields = Object.keys(parts);
const headers = [
  'Method|F|Audio QA|Audio QA|Audio QA|Audio QA|Visual QA|Visual QA|Visual QA|Visual QA|AVQA|AVQA|AVQA|AVQA|AVQA|AVQA|AVQA|AVQA|AVQA|AVQA|All',
  'Method|F|CNT|CNT|COMP|COMP|CNT|CNT|LOC|LOC|EXIST|EXIST|LOC|LOC|CNT|CNT|COMP|COMP|TEMP|TEMP|Avg.',
  'Method|F|H|T|H|T|H|T|H|T|H|T|H|T|H|T|H|T|H|T|Avg.',
];

export function fortisRows(html: string): LeaderboardRow[] {
  const full = [...html.matchAll(/<figure\b[^>]*>[\s\S]*?<\/figure>/gi)]
    .map((m) => m[0])
    .filter((f) => /Table 5: Experimental results \(%\) on the full FortisAVQA test split \(211,572 questions\)\./.test(text(f)) &&
      text(f).includes('F represents whether the MCCD strategy is integrated.'));
  if (full.length !== 1) throw new Error('FortisAVQA full test caption missing or ambiguous');
  const tables = paperTables(full[0]).map(grid);
  if (tables.length !== 1 || tables[0].length !== 19 ||
      !headers.every((s, i) => tables[0][i].join('|') === s)) throw new Error('FortisAVQA Table 5 changed');
  const models = new Set<string>();
  const rows = tables[0].slice(3).map(([model, flag, ...cells]) => {
    if (!model || !['✓', '✗'].includes(flag) || cells.length !== fields.length + 1 ||
        cells.some((c) => !/^\d+\.\d{2}$/.test(c) || Number(c) > 100)) throw new Error('Bad FortisAVQA row');
    models.add(model);
    const metrics = Object.fromEntries(fields.map((k, i) => [k, Number(cells[i])]));
    return { model, setting: 'MCCD strategy: ' + flag, score: Number(cells.at(-1)), metrics };
  });
  if (models.size !== 8) throw new Error('FortisAVQA expected paired runs');
  return checked(rows, 16);
}

const board: Leaderboard = {
  benchmark: 'fortisavqa', static: 'paper', url, feed: url, terms: PAPER_TERMS,
  headline: 'Table 5 reports accuracy on all 211,572 questions. Table 6 uses a separate sample of 2,123 questions.',
  parts,
  async fetch() { return fortisRows(await paperHtml(url)); },
};
export default board;
