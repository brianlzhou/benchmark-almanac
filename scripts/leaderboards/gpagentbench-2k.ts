import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, firstNum, guardSnapshot, isRefRow, parseLtxTables } from '../lib/boards/np-ax3-tables.ts';

const board: Leaderboard = {
  benchmark: 'gpagentbench-2k',
  static: 'paper',
  url: 'https://arxiv.org/abs/2608.30188',
  feed: 'https://arxiv.org/html/2608.30188',
  terms: 'Tables 1 and 8 from the GPAgentBench-2K paper (arXiv:2608.30188, CC BY 4.0).',
  headline: 'Zero-shot clinical diagnosis accuracy across off-the-shelf models in the GPAgentBench-2K primary-care environment.',
  stats: {
    txScore: { name: 'Treatment Score', unit: '%', better: 'higher' },
    mgmtAcc: { name: 'Management Accuracy', unit: '%', better: 'higher' },
    missRefer: { name: 'Missed Referral Rate', unit: '%', better: 'lower' },
    missGp: { name: 'Missed GP Management Rate', unit: '%', better: 'lower' },
    avgTurns: { name: 'Average Turns', unit: 'count', better: 'lower' },
    clinicalCost: { name: 'Simulated Diagnostic Test Cost', unit: 'usd', better: 'lower' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml('2608.30188');
    const tables = parseLtxTables(html);
    const t1 = tables.find((t) => /Table\s+1\b/i.test(t.caption) && /Zero-shot evaluation/i.test(t.caption));
    const t8 = tables.find((t) => /Table\s+8\b/i.test(t.caption) && /Extended results/i.test(t.caption));
    if (!t1) throw new Error('GPAgentBench-2K Table 1 not found');
    const rows: LeaderboardRow[] = [];
    for (const tbl of [t1, ...(t8 ? [t8] : [])]) {
      for (const r of tbl.rows) {
        const raw = r[1]?.trim() ?? '';
        if (!raw || /^(?:Model|Method|General Purpose|Medical)$/i.test(raw) || isRefRow(raw)) continue;
        const dx = firstNum(r[2]);
        if (dx === undefined) continue;
        const tx = firstNum(r[3]);
        const mgmt = firstNum(r[4]);
        const mr = firstNum(r[5]);
        const mgp = firstNum(r[6]);
        const turns = firstNum(r[7]);
        const cost = firstNum(r[8]);
        const name = raw.replace(/^Qwen2\.5\s*\((\d+B)\)$/i, 'Qwen2.5-$1-Instruct');
        rows.push({
          model: guardSnapshot(name),
          score: dx,
          metrics: {
            ...(tx !== undefined ? { txScore: tx } : {}),
            ...(mgmt !== undefined ? { mgmtAcc: mgmt } : {}),
            ...(mr !== undefined ? { missRefer: mr } : {}),
            ...(mgp !== undefined ? { missGp: mgp } : {}),
            ...(turns !== undefined ? { avgTurns: turns } : {}),
            ...(cost !== undefined ? { clinicalCost: cost } : {}),
          },
        });
      }
    }
    return rows;
  },
};

export default board;
