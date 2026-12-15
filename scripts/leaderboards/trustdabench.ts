import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, firstNum, guardSnapshot, isRefRow, parseLtxTables } from '../lib/boards/np-ax3-tables.ts';

const board: Leaderboard = {
  benchmark: 'trustdabench',
  static: 'paper',
  url: 'https://arxiv.org/abs/2608.24145',
  feed: 'https://arxiv.org/html/2608.24145',
  terms: 'Tables 2 and 3 from the TrustDABench paper (arXiv:2608.24145, CC BY 4.0).',
  headline: 'Average evidence-boundary Mean Reliability Score (MRS) across AIDABench-QA and DABench, with perturbation robustness ASR in stats.',
  parts: {
    aidaMrs: 'AIDABench-QA MRS',
    daMrs: 'DABench MRS',
  },
  stats: {
    robustnessAsr: { name: 'Perturbation Robustness ASR', unit: '%', better: 'lower' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml('2608.24145');
    const tables = parseLtxTables(html);
    const t2 = tables.find((t) => /Table\s+2\b/i.test(t.caption) && /Reliability results/i.test(t.caption));
    if (!t2) throw new Error('TrustDABench Table 2 not found');
    const t3 = tables.find((t) => /Table\s+3\b/i.test(t.caption) && /Robustness results/i.test(t.caption));
    const robMap = new Map<string, number>();
    if (t3) {
      for (const r of t3.rows) {
        const name = r[0]?.trim() ?? '';
        const asr = firstNum(r[5]);
        if (name && asr !== undefined && !/^Model$/i.test(name)) robMap.set(name, asr);
      }
    }
    const rows: LeaderboardRow[] = [];
    for (const r of t2.rows) {
      const name = r[0]?.trim() ?? '';
      if (!name || /^Model$/i.test(name) || isRefRow(name)) continue;
      const avgMrs = firstNum(r[9]);
      if (avgMrs === undefined) continue;
      const aidaMrs = firstNum(r[4]);
      const daMrs = firstNum(r[8]);
      const robAsr = robMap.get(name);
      rows.push({
        model: guardSnapshot(name),
        score: avgMrs,
        metrics: {
          ...(aidaMrs !== undefined ? { aidaMrs } : {}),
          ...(daMrs !== undefined ? { daMrs } : {}),
          ...(robAsr !== undefined ? { robustnessAsr: robAsr } : {}),
        },
      });
    }
    return rows;
  },
};

export default board;
