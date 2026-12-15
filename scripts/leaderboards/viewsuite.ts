import { tables } from '../lib/html.ts';
import { fetchText } from '../lib/util.ts';
import type { BoardPart, Leaderboard, LeaderboardRow } from './types.ts';

const tasks = ['Path-to-View', 'View-to-Path', 'Interactive View Planning'];
const lengths = ['Short', 'Long', 'All'];
const parts: Record<string, BoardPart> = {};
for (const [index, code] of ['p2v', 'v2p', 'ivp'].entries()) {
  for (const length of lengths) {
    parts[code + length] = { name: tasks[index] + ' (' + length.toLowerCase() + ')', group: tasks[index],
      note: index === 2 ? 'Success rate for interactive camera movement.' : index === 1 ? 'Accuracy when selecting a camera path.' : 'Accuracy when selecting a view.' };
  }
}
function score(cell: string): number {
  if (!/^\d+(?:\.\d+)?$/.test(cell) || Number(cell) > 100) throw new Error('Invalid ViewSuite percentage');
  return Number(cell);
}
const board: Leaderboard = {
  benchmark: 'viewsuite',
  url: 'https://viewagent.github.io/#results',
  feed: 'https://viewagent.github.io/',
  terms: 'Public ViewSuite results from the authors of Planning with the Views. The underlying ScanNet meshes have separate access terms.',
  headline: 'The authors report an overall score for 530 view pairs in the ViewSuite-5K test. Two tasks measure accuracy. Interactive View Planning measures success.',
  parts,
  async fetch() {
    const source = await fetchText(this.feed, {}, 1);
    if (!/ViewSuite-5K test\s*\(530 view pairs\)/.test(source)) throw new Error('The ViewSuite test split changed');
    const candidates = tables(source).filter(t => t[0]?.map(c => c.text).join('|') === ['Model', ...tasks, 'Overall'].join('|'));
    if (candidates.length !== 1) throw new Error('Expected a single ViewSuite summary table');
    const [, header, ...body] = candidates[0];
    if (header?.map(c => c.text).join('|') !== tasks.flatMap(() => lengths).join('|')) throw new Error('ViewSuite split columns changed');
    const rows: LeaderboardRow[] = [];
    const seen = new Set<string>();
    let open: boolean | undefined;
    for (const cells of body) {
      const [model, ...values] = cells.map(c => c.text);
      if (cells.length === 1 && (model === 'Proprietary Models' || model === 'Open-Weight Models')) {
        open = model === 'Open-Weight Models';
        continue;
      }
      if (model === 'Random Response') continue;
      if (!model || open === undefined || seen.has(model) || values.length !== 10) throw new Error('Unexpected ViewSuite row');
      seen.add(model);
      const metrics = Object.fromEntries(Object.keys(parts).map((k, i) => [k, score(values[i])]));
      rows.push({ model, score: score(values[9]), metrics, open });
    }
    if (rows.length < 13 || !rows.some(r => r.open) || !rows.some(r => !r.open)) throw new Error('Incomplete ViewSuite results');
    return rows;
  },
};
export default board;
