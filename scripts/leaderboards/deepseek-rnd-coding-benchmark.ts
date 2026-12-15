import { createHash } from 'node:crypto';
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperHtml, PAPER_TERMS } from '../lib/boards/arxiv-throttled.ts';
import { tables } from '../lib/html.ts';

const feed = 'https://arxiv.org/html/2606.19348';
export function readResearch(html: string): LeaderboardRow[] {
  // Include the 30-task scope and the table caption. The adjacent survey has 85 respondents.
  const blocks = html.match(/<section id="S5\.SS4\.SSS4"[\s\S]*?<\/figure>/g);
  if (!html.includes('href="/abs/2606.19348v1"') || blocks?.length !== 1 ||
    (html.match(/id="S5\.T8"/g) ?? []).length !== 1 ||
    createHash('sha256').update(blocks[0]).digest('hex') !==
      'cd90cc380704d4c072e4699c145482283f6480e845931cf68d0ef4bc8bcf7b1a')
    throw new Error('Review DeepSeek-V4 §5.4.4 and Table 8');
  const [head, row] = tables(blocks[0])[0].map(r => r.map(c => c.text));
  if (head.join('|') !== 'Model|Haiku 4.5|Sonnet 4.5|DeepSeek-V4-Pro-Max|Opus 4.5|Opus 4.5 Thinking|Opus 4.6 Thinking'
    || row[0] !== 'Pass Rate (%)' || row.length !== head.length) throw new Error('Unexpected R&D columns');
  return head.slice(1).map((label, i) => {
    const model = label.replace(/-Max$| Thinking$/, '');
    const setting = label.endsWith('-Max') ? 'Max' : label.endsWith(' Thinking') ? 'Thinking' : undefined;
    const score = Number(row[i + 1]);
    if (!/^\d+$/.test(row[i + 1]) || score > 100) throw new Error('Unexpected pass rate');
    return { model, score, setting, harness: 'Coding agent (harness undisclosed)' };
  });
}
const board: Leaderboard = {
  benchmark: 'deepseek-rnd-coding-benchmark', url: feed + '#S5.T8', feed,
  terms: PAPER_TERMS, static: 'paper', harnesses: 'system',
  headline: 'DeepSeek reports pass rates on 30 internal coding tasks with human-written rubrics. The authors distinguish reasoning settings and give no harness name here.',
  async fetch() { return readResearch(await paperHtml(feed)); },
};
export default board;
