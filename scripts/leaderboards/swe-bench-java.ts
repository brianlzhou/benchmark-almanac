import type { Leaderboard } from './types.ts';
import { verifiedResultTable } from '../lib/boards/verified-ltx-result.ts';

// The original Java benchmark is called SWE-bench-java-verified in this paper.
// Table 3 uses pie charts without numerical labels for individual repositories.
const board: Leaderboard = {
  benchmark: 'swe-bench-java',
  url: 'https://arxiv.org/abs/2408.14354',
  feed: 'https://arxiv.org/html/2408.14354',
  static: 'paper',
  terms: 'Table 2 of arXiv:2408.14354 reports these results under CC BY 4.0.',
  headline: 'The score is the percentage of all 91 SWE-bench-java-verified issues that SWE-agent resolved. The authors report incomplete runtime configuration for some issues.',
  harnesses: 'system',
  stats: {
    resolved: { name: 'Issues resolved', unit: 'count', better: 'higher' },
    total: { name: 'Issues evaluated', unit: 'count' },
  },
  async fetch() {
    const rows = await verifiedResultTable(board.feed, 'S3.T2', '4495c766a9c6fdb8dc9028c1a28fd38accae3d707fc1fdca40585a938b4e5aad');
    if (rows.length !== 6) throw new Error('Unexpected number of SWE-agent runs');
    return rows.slice(1).map(([method, value]) => {
      const identity = method.match(/^(SWE-agent)\+([^+]+)$/);
      const result = value.match(/^(\d+\.\d+)\s*%\s*\((\d+)\/(91)\)$/);
      if (!identity || !result) throw new Error('Unrecognized Java result');
      const [score, resolved, total] = result.slice(1).map(Number);
      if (Math.abs(score - 100 * resolved / total) > 0.005) throw new Error('Inconsistent resolved rate');
      return { model: identity[2], harness: identity[1], score, metrics: { resolved, total } };
    });
  },
};
export default board;
