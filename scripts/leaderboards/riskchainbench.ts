import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, firstNum, guardSnapshot, isRefRow, parseLtxTables } from '../lib/boards/np-ax2-tables.ts';

const MODEL_MAP: Record<string, string> = {
  'GPT-5.6 SOL': 'GPT-5.6 Sol',
};

const board: Leaderboard = {
  benchmark: 'riskchainbench',
  static: 'paper',
  url: 'https://arxiv.org/abs/2609.16900',
  feed: 'https://arxiv.org/html/2609.16900',
  terms: 'Table 2 from the RiskChainBench paper (arXiv:2609.16900, CC BY 4.0).',
  headline: 'Entry-gated end-to-end accuracy across 600 deceptive platform abuse websites.',
  stats: {
    webOnlyAcc: { name: 'Correct-Routing Web-Only Accuracy', unit: '%' },
    routingLoss: { name: 'Entry-Gating Loss (pp)', unit: 'score', better: 'lower' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml('2609.16900');
    const tables = parseLtxTables(html);
    const tbl = tables.find((t) => /Table\s+2\b/i.test(t.caption) && /entry-gated/i.test(t.caption));
    if (!tbl) throw new Error('RiskChainBench Table 2 not found');
    const rows: LeaderboardRow[] = [];
    for (const r of tbl.rows) {
      const name = r[0]?.trim() ?? '';
      if (!name || /^System$/i.test(name) || isRefRow(name)) continue;
      const webOnly = firstNum(r[1]);
      const gated = firstNum(r[2]);
      const loss = firstNum(r[3]);
      if (gated === undefined) continue;
      rows.push({
        model: MODEL_MAP[name] ?? guardSnapshot(name),
        score: gated,
        metrics: {
          ...(webOnly !== undefined ? { webOnlyAcc: webOnly } : {}),
          ...(loss !== undefined ? { routingLoss: loss } : {}),
        },
      });
    }
    return rows;
  },
};

export default board;
