// Only the second table is AnyToolBench. The six group scores and their average belong to filtered ToolBench.
import type { Leaderboard } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { markdownTables } from '../lib/boards/github-markdown.ts';
import { checkedRows, guardFrontierSnapshot } from '../lib/boards/lb-w4-webb-snapshot.ts';
import { decimal, resultRows } from '../lib/boards/official-table-columns.ts';

const feed = 'https://raw.githubusercontent.com/dyabel/AnyTool/HEAD/README.md';
const board: Leaderboard = {
  benchmark: 'anytoolbench',
  url: 'https://github.com/dyabel/AnyTool',
  feed,
  terms: 'The AnyTool authors publish aggregate pass rates in their public README without separate terms for the results.',
  headline: 'Pass rate on AnyToolBench with the DFSDT solver.',
  harnesses: 'system',
  async fetch() {
    const md = await fetchText(feed);
    const section = md.split('Results on our AnyToolBench.')[1]?.split(/^# /m)[0];
    if (!section?.includes('DFSDT implementation in the solver') || !section.includes('PR: pass rate')) {
      throw new Error('AnyToolBench protocol missing');
    }
    const data = resultRows(markdownTables(section), 'Method|API Retriever|Solver|PR (%)');
    return checkedRows(data.map(([method, retriever, solver, pr]) => {
      const model = guardFrontierSnapshot(solver.replace(/^SR /, ''));
      const harness = method === solver ? retriever : method.replace(/ \(Ours\)$/, '');
      const setting = `API retriever: ${retriever}, solver: ${solver} with DFSDT`;
      return { model, harness, setting, score: decimal(pr, 100) };
    }), 4, 'AnyToolBench');
  },
};
export default board;
