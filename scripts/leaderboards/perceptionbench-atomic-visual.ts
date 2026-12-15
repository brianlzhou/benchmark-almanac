// Table 1 and the Moonshot README publish the same 16 rows. Preserve this
// paper reader's existing metric keys until the two catalog IDs are reconciled.
import type { Leaderboard } from './types.ts';
import { paperHtml, PAPER_TERMS } from '../lib/boards/arxiv-throttled.ts';
import { paper, parts, stats, perceptionPaper } from './perceptionbench-moonshot.ts';

function key(k: string) {
  return Object.hasOwn(parts, k) ? (k === 'Ctx' ? 'context' : k.toLowerCase()) : k;
}
function paperKeys<T>(values: Record<string, T>) {
  return Object.fromEntries(Object.entries(values).map(([k, value]) => [key(k), value]));
}

export default {
  benchmark: 'perceptionbench-atomic-visual', static: 'paper',
  url: 'https://arxiv.org/abs/2607.24957', feed: paper, terms: PAPER_TERMS,
  headline: 'Table 1 reports accuracy across 3,000 questions on ten visual perception skills.',
  parts: paperKeys(parts), stats,
  async fetch() {
    const rows = perceptionPaper(await paperHtml(paper));
    return rows.map(r => ({ ...r, metrics: paperKeys(r.metrics!) }));
  },
} satisfies Leaderboard;
