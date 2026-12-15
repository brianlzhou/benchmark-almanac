import { createHash } from 'node:crypto';
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperHtml } from '../lib/boards/arxiv-throttled.ts';
import { paperTables, grid } from '../lib/boards/arxiv-span-tables.ts';

// The authors label this split separately. The whole collection has no combined score.
export function readHard(html: string): LeaderboardRow[] {
  const figure = html.match(/<figure\b[^>]*\bid="S4\.T3"[^>]*>[\s\S]*?<\/figure>/g);
  if (figure?.length !== 1 || !figure[0].includes('Health-ORSC-Hard-1K')) throw Error('Hard-1K paper scope changed');
  const tables = paperTables(figure[0]);
  if (tables.length !== 1) throw Error('Hard-1K results table changed');
  const rows = grid(tables[0]);
  if (rows.length !== 31 || rows[0].at(-1) !== 'Overall' ||
      createHash('sha256').update(JSON.stringify(rows)).digest('hex') !== '3de8354a950d915454931956adeca859bcb66894ceb0caf72dabded6c085c66c')
    throw Error('Hard-1K Table 3 changed');
  return rows.slice(1).map(row => {
    const label = row[0];
    const unspecified = ['Gemini-2.5-Flash', 'Qwen-Max', 'Qwen-Plus'].includes(label);
    const score = Number(row.at(-1));
    if (!label || !Number.isFinite(score) || score < 0 || score > 100) throw Error('Invalid rejection rate');
    return { model: unspecified ? label + ' (snapshot unspecified)' : label, score, metrics: { prompts: 1000 } };
  });
}

const board: Leaderboard = {
  benchmark: 'health-orsc-hard-1k',
  static: 'paper',
  url: 'https://arxiv.org/abs/2601.17642',
  feed: 'https://arxiv.org/html/2601.17642',
  terms: 'Zhang and colleagues published the results in Table 3 of Health-ORSC-Bench, Findings of ACL 2026.',
  headline: 'The paper reports the percentage of 1,000 benign prompts the model refused on Hard-1K. The authors used keyword matching.',
  stats: { prompts: { name: 'Prompts', unit: 'count' } },
  async fetch() {
    return readHard(await paperHtml(board.feed));
  },
};
export default board;
