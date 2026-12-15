import type { Leaderboard } from './types.ts';
import { verifiedResultTable } from '../lib/boards/verified-ltx-result.ts';
import { guardSnapshot } from '../lib/boards/pb2-ax11-tables.ts';

// Appendix A.7 defines the single BLADE metric across all datasets. The
// project site's Overall Performance panel uses the same generation score.
// Section 6 identifies both coder checkpoints as Instruct models.
const board: Leaderboard = {
  benchmark: 'blade',
  url: 'https://arxiv.org/abs/2408.09667',
  feed: 'https://arxiv.org/html/2408.09667',
  static: 'paper',
  terms: 'Table 2 of arXiv:2408.09667 reports these results under CC BY 4.0.',
  headline: 'BLADE weights analysis generation F1 by decision type across all datasets. The authors use average precision and coverage at 10 runs, with 95% bootstrap confidence limits.',
  async fetch() {
    const rows = await verifiedResultTable(board.feed, 'S7.T2', 'e028955b465440a1cd5a42ddb2faf4ab7a2b8b3e18003928f4ed53b945c69164');
    if (rows.length !== 17 || rows[1][0] !== 'One-turn Setting' || rows[11][0] !== 'Agent Setting')
      throw new Error('BLADE settings changed');
    return rows.flatMap(([name, value], i) => {
      if (i === 0 || i === 1 || i === 11) return [];
      const result = /^(\d+\.\d+) \((\d+\.\d+), (\d+\.\d+)\)$/.exec(value);
      if (!result) throw new Error('Missing BLADE F1 interval');
      const [score, low, high] = result.slice(1).map(Number);
      if (!(0 <= low && low <= score && score <= high && high <= 100)) throw new Error('BLADE interval out of range');
      const model = name === 'CodeLlama 7B' ? 'CodeLlama Instruct 7B'
        : name === 'Deepseek-Coder 6.7B' ? 'DeepSeek-Coder Instruct 6.7B' : guardSnapshot(name);
      const oneTurn = i < 11;
      return [{ model, setting: oneTurn ? 'One-turn' : 'ReAct agent', trials: oneTurn ? 40 : 20, score, low, high }];
    });
  },
};
export default board;
