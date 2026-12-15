// Score.py L124–148, 214–217, 252–276: ConScore[D] counts all three answers
// correct per image across all tasks. ConScore[C] is a different, caption-based measure.
// The authors publish different top fives. Do not impute the missing D score for GPT-4V.
import type { Leaderboard } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { markdownTables } from '../lib/boards/github-markdown.ts';
import { checkedRows } from '../lib/boards/lb-w4-webb-snapshot.ts';
import { decimal, resultRows } from '../lib/boards/official-table-columns.ts';

const feed = 'https://raw.githubusercontent.com/foundation-multimodal-models/ConBench/HEAD/README.md';
const board: Leaderboard = {
  benchmark: 'conbench',
  url: 'https://github.com/foundation-multimodal-models/ConBench',
  feed,
  terms: 'The authors release ConBench under the Apache 2.0 license and publish the two rankings in their README.',
  headline: 'ConScore[D] is the percentage of images for which the model answers all three questions correctly across all tasks.',
  stats: {
    dRank: { name: 'ConScore[D] rank', unit: 'count', better: 'lower' },
    caption: { name: 'ConScore[C]', unit: '%', better: 'higher',
      note: 'Consistency between captions and answers to the three question types, where the model also appears in the caption ranking.' },
    cRank: { name: 'ConScore[C] rank', unit: 'count', better: 'lower' },
  },
  async fetch() {
    const md = await fetchText(feed);
    const section = md.split('## 🏆 Leaderboard')[1]?.split(/^## /m)[0];
    if (!section) throw new Error('Missing ConBench leaderboard');
    const tables = markdownTables(section);
    const ranking = (kind: 'D' | 'C') => {
      const rows = resultRows(tables, 'Rank|Teacher|ConScore[' + kind + ']');
      if (rows.length < 5 || new Set(rows.map(r => r[1])).size !== rows.length) {
        throw new Error('Incomplete or duplicate ConBench ' + kind + ' ranking');
      }
      return rows.map(([rank, name, value]) => ({ name, rank: decimal(rank), value: decimal(value, 100) }));
    };
    const captions = new Map(ranking('C').map(row => [row.name, row]));
    return checkedRows(ranking('D').map(({ name, rank, value }) => {
      const metrics: Record<string, number> = { dRank: rank };
      const c = captions.get(name);
      if (c) { metrics.caption = c.value; metrics.cRank = c.rank; }
      const model = /^(GPT-4-Omni|Qwen-VL-Max|Gemini-Ultra-Vision)$/.test(name)
        ? name + ' (snapshot unspecified)' : name;
      return { model, score: value, metrics };
    }), 5, 'ConBench');
  },
};
export default board;
