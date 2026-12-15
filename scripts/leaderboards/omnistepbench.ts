import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, firstNum, guardSnapshot, isRefRow, parseLtxTables } from '../lib/boards/np-ax2-tables.ts';

const board: Leaderboard = {
  benchmark: 'omnistepbench',
  static: 'paper',
  url: 'https://arxiv.org/abs/2609.06059',
  feed: 'https://arxiv.org/html/2609.06059',
  terms: 'Table 1 from the OmniStepBench paper (arXiv:2609.06059, CC BY 4.0).',
  headline: 'Task-count-weighted text accuracy across Single-Step, Multi-Step, and Multi-Turn OpenClaw execution forms.',
  stats: {
    mmAvg: { name: 'Multi-Modal Weighted Avg', unit: '%' },
    textSs: { name: 'Text Single-Step', unit: '%' },
    textMs: { name: 'Text Multi-Step', unit: '%' },
    textMt: { name: 'Text Multi-Turn', unit: '%' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml('2609.06059');
    const tables = parseLtxTables(html);
    const tbl = tables.find((t) => /Table\s+1\b/i.test(t.caption) && /OmniStepBench/i.test(t.caption));
    if (!tbl) throw new Error('OmniStepBench Table 1 not found');
    const rows: LeaderboardRow[] = [];
    let deployment = '';
    for (const r of tbl.rows) {
      const name = r[0]?.trim() ?? '';
      if (!name) continue;
      if (/^API\s+Deployment/i.test(name)) { deployment = 'API'; continue; }
      if (/^Local\s+Deployment/i.test(name)) { deployment = 'Local'; continue; }
      if (/^Model$/i.test(name) || isRefRow(name)) continue;
      const textSs = firstNum(r[1]);
      const textMs = firstNum(r[2]);
      const textMt = firstNum(r[3]);
      const textAvg = firstNum(r[4]);
      const mmAvg = firstNum(r[8]);
      if (textAvg === undefined) continue;
      rows.push({
        model: guardSnapshot(name),
        ...(deployment ? { setting: deployment } : {}),
        score: textAvg,
        metrics: {
          ...(mmAvg !== undefined ? { mmAvg } : {}),
          ...(textSs !== undefined ? { textSs } : {}),
          ...(textMs !== undefined ? { textMs } : {}),
          ...(textMt !== undefined ? { textMt } : {}),
        },
      });
    }
    return rows;
  },
};

export default board;
