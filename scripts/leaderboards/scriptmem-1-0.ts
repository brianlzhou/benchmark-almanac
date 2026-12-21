// All rows in the May comparison use the same backbone. Keep the five systems separate.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { markdownTables } from '../lib/boards/github-markdown.ts';
import { fetchText } from '../lib/util.ts';

const feed = 'https://raw.githubusercontent.com/memorax-ai/ScriptMem/main/README.md';
const methods = ['MemoraX', 'EverMemOS', 'Mem0', 'MemOS', 'M-Flow'];

export function scriptMemRows(markdown: string): LeaderboardRow[] {
  const sections = markdown.split(/^## 🏆 Leaderboard\s*$/m);
  if (sections.length !== 2 || !markdown.includes('ScriptMem v1.0 released: 457 questions across 4 script-derived source works.')) {
    throw new Error('Review ScriptMem version or scope');
  }
  const section = sections[1].split(/^## /m)[0];
  const grids = markdownTables(section);
  if (!section.includes('Overall accuracy under unified GPT-4o-mini backbone.') ||
      grids.length !== 1 || grids[0][0]?.join('|') !== 'Rank|Method|Overall|Date' || grids[0].length !== methods.length + 1) {
    throw new Error('Review ScriptMem backbone or columns');
  }
  return grids[0].slice(1).map((row, index) => {
    const [, harness, accuracy, date] = row;
    if (row.length !== 4 || harness !== methods[index] || date !== '2026.05' ||
        !/^\d+(?:\.\d+)?%$/.test(accuracy) || parseFloat(accuracy) > 100) {
      throw new Error('Review ScriptMem method, period or accuracy');
    }
    return { model: 'GPT-4o-mini', harness, setting: 'May 2026', score: parseFloat(accuracy) };
  });
}

const board: Leaderboard = {
  benchmark: 'scriptmem-1-0',
  url: 'https://github.com/memorax-ai/ScriptMem/blob/main/README.md#-leaderboard',
  feed,
  terms: 'The ScriptMem team publishes aggregate results on GitHub. CC BY-NC 4.0 covers its original materials and excludes third-party scripts.',
  headline: 'The authors report overall accuracy for five memory systems using GPT-4o mini.',
  harnesses: 'system',
  async fetch() {
    return scriptMemRows(await fetchText(feed));
  },
};
export default board;
