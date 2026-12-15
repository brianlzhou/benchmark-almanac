// WorkArena L1 is the 33-task atomic benchmark. The paper and BrowserGym cover all 33 tasks.
// WorkArena++ has separate curricula and stays on its own record.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { numberCell, paperHtml } from '../lib/boards/arxiv-throttled.ts';
import { grid, paperTables } from '../lib/boards/arxiv-span-tables.ts';
import { addGym, browserGym, gymAliases, protocol, readGym } from '../lib/boards/browsergym.ts';

const feed = 'https://arxiv.org/html/2403.07718';
const categories: Record<string, string> = {
  'Dashboard (4)': 'Dashboard', 'Form (5)': 'Form', 'Knowledge (1)': 'Knowledge',
  'List-filter (6)': 'List filter', 'List-sort (6)': 'List sort', 'Menu (2)': 'Menu',
  'Service catalog (9)': 'Service catalog',
};
const ids: Record<string, string> = {
  'GPT-3.5': 'gpt-3.5-turbo-1106', 'GPT-4o': 'gpt-4o-2024-05-13',
  'GPT-4o-V': 'gpt-4o-2024-05-13', Llama3: 'Llama-3-70B-Instruct',
};
const baseline = 'BrowserGym baseline agent';

export function workArenaRows(html: string): LeaderboardRow[] {
  const t = paperTables(html).map(grid).find(t => t.some(r => r[0] === 'WorkArena (33 tasks)'));
  if (!t || t[0].length !== 9) throw new Error('WorkArena L1 results changed');
  const read = (name: string, column: number) => {
    const found = t.filter(r => r[0] === name);
    if (found.length !== 1) throw new Error('Missing or duplicate WorkArena category ' + name);
    const value = numberCell(found[0][column]);
    const stderr = numberCell(found[0][column + 1].replace(/^\\pm\s*/, ''));
    if ([value, stderr].some(n => n < 0 || n > 100)) throw new Error('Invalid WorkArena value for ' + name);
    return [value, stderr];
  };
  const rows: LeaderboardRow[] = [];
  const seen = new Set<string>();
  for (let column = 1; column < t[0].length; column += 2) {
    const label = t[0][column];
    if (!ids[label] || seen.has(label) || label !== t[0][column + 1]) throw new Error('Invalid WorkArena model ' + label);
    seen.add(label);
    const [score, stderr] = read('WorkArena (33 tasks)', column);
    const metrics: Record<string, number> = { stderr };
    for (const category of Object.keys(categories)) {
      [metrics[category], metrics[category + 'Stderr']] = read(category, column);
    }
    rows.push({
      model: ids[label], harness: baseline, score, metrics, trials: 10,
      setting: label === 'GPT-4o-V' ? 'vision and accessibility tree' : 'accessibility tree',
    });
  }
  return rows;
}

const board: Leaderboard = {
  benchmark: 'workarena', url: feed, feed, harnesses: 'system', reference: [baseline],
  terms: 'The authors publish WorkArena Table 2 on arXiv. Source terms and attribution requirements apply.',
  parts: Object.fromEntries(Object.entries(categories).map(([key, name]) => [key, { name, group: 'Task type' }])),
  aliases: { ...gymAliases, 'Llama-3-70B-Instruct': 'llama-3-70b' },
  verified: protocol, sources: { browsergym: browserGym },
  async fetch() {
    const rows = workArenaRows(await paperHtml(feed));
    return addGym(rows, await readGym('WorkArena-L1'));
  },
};
export default board;
