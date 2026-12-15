// QAConv V1.1 tests the same QA task with the grounded chunk supplied or retrieved.
// The README keeps the older V1.0 results in HTML comments between the visible tables.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { markdownTables } from '../lib/boards/github-markdown.ts';
import { checkedRows } from '../lib/boards/lb-w4-webb-snapshot.ts';
import { decimal, resultRows } from '../lib/boards/official-table-columns.ts';

const feed = 'https://raw.githubusercontent.com/salesforce/QAConv/HEAD/README.md';
const board: Leaderboard = {
  benchmark: 'qaconv',
  url: 'https://github.com/salesforce/QAConv#leaderboard',
  feed,
  terms: 'Salesforce publishes aggregate scores in its README. The source describes separate restrictions on the conversation data.',
  headline: 'Exact match on QAConv V1.1 with the grounded chunk supplied in Chunk Mode or retrieved in Full Mode.',
  harnesses: 'system',
  stats: {
    f1: { name: 'F1', unit: '%', better: 'higher' },
    fzr: { name: 'FZ-R', unit: '%', better: 'higher' },
  },
  async fetch() {
    const md = (await fetchText(feed)).replace(/<!--[\s\S]*?-->/g, '');
    const section = md.split(/^## Leaderboard\s*$/m)[1]?.split(/^## /m)[0];
    if (!section?.includes('results shown below is from V1.1')) throw new Error('Check QAConv version');
    const rows: LeaderboardRow[] = [];
    for (const mode of ['Chunk', 'Full']) {
      const group = section.split(`#### ${mode} Mode Performance`)[1]?.split(/^#### /m)[0];
      for (const training of ['Zero-Shot', 'Fine-Tune']) {
        const block = group?.split(`* ${training}`)[1]?.split(/^\* /m)[0];
        if (!block) throw new Error(`Missing QAConv ${mode} ${training} results`);
        const data = resultRows(markdownTables(block), '|EM|F1|FZ-R');
        const setting = `V1.1, ${mode} Mode, ${training}`;
        const runs = data.filter(([name]) => name !== 'Human Performance').map(([name, em, f1, fzr]) => {
          const harness = name.startsWith('BM25 + ') ? 'BM25' : undefined;
          const model = name.replace(/^BM25 \+ /, '');
          return { model, setting, harness, score: decimal(em, 100), metrics: { f1: decimal(f1, 100), fzr: decimal(fzr, 100) } };
        });
        rows.push(...checkedRows(runs, 8, setting));
      }
    }
    return checkedRows(rows, 33, 'QAConv');
  },
};
export default board;
