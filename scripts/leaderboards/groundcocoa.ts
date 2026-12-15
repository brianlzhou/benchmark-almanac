// Table 3 marks the four least-to-most runs with an asterisk. They use
// 200 examples and appear separately in the task tables.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperHtml, PAPER_TERMS } from '../lib/boards/arxiv-throttled.ts';
import { grid, paperTables, checked } from '../lib/boards/arxiv-span-tables.ts';
import { text } from '../lib/html.ts';

const url = 'https://arxiv.org/html/2404.04237';
export function cocoaRows(html: string): LeaderboardRow[] {
  const tables = paperTables(html).map(grid).filter((g) => g[0]?.join('|') === '|Regular|Atypical|Total');
  if (tables.length !== 1 || !text(html).includes('subset of 200 samples from GroundCocoa'))
    throw new Error('GroundCocoa sample or headers changed');
  const out: LeaderboardRow[] = [];
  const sampled = new Set<string>();
  const groups = new Set<string>();
  for (const row of tables[0].slice(1)) {
    const [label, regular, atypical, total] = row;
    if (/^(Open|Closed)-source Models$/.test(label) && !row.slice(1).some(Boolean)) {
      groups.add(label);
      continue;
    }
    if (row.length !== 4 || row.slice(1).some((x) => !/^\d+\.\d{2}$/.test(x) || Number(x) > 100))
      throw new Error('GroundCocoa malformed result');
    const [model, setting, extra] = label.split(' + ');
    if (!model || extra !== undefined) throw new Error('GroundCocoa label changed');
    if (setting && /^L2M\s*[∗*]$/.test(setting)) {
      if (sampled.has(model)) throw new Error('Repeated GroundCocoa sample');
      sampled.add(model);
      continue;
    }
    if (setting !== undefined && !/^CoT-(full|partial)$/.test(setting)) throw new Error('Unknown GroundCocoa split');
    out.push({ model, setting, score: Number(total), metrics: { regular: Number(regular), atypical: Number(atypical) } });
  }
  if (sampled.size !== 4 || out.length !== 18 || groups.size !== 2) throw new Error('Incomplete GroundCocoa comparison');
  return checked(out, 18);
}

const board: Leaderboard = {
  benchmark: 'groundcocoa', static: 'paper', url, feed: url, terms: PAPER_TERMS,
  headline: 'The full test compares direct prompts with two chain-of-thought settings. The least-to-most prompts use 200 examples.',
  parts: { regular: 'Regular', atypical: 'Atypical' },
  async fetch() { return cocoaRows(await paperHtml(url)); },
};
export default board;
