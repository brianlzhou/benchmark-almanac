import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, firstNum, guardSnapshot, parseLtxTables, round } from '../lib/boards/np-ax4-tables.ts';

const ARXIV_ID = '2606.02214';

const MODEL_ALIAS: Record<string, string> = {
  'Llama3.1-8B': 'Llama 3.1 8B',
  'Llama3-8B': 'Llama 3 8B',
  'GLM4-9B': 'GLM-4-9B',
};

const board: Leaderboard = {
  benchmark: 'rvdb-value-decision',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV_ID}`,
  feed: `https://arxiv.org/html/${ARXIV_ID}`,
  terms: 'Tables 2 and 5 from the RVDB paper (arXiv:2606.02214).',
  headline: 'Decision invariance rate (100 minus Average Decision Flip Rate across role-gender swaps, higher is better, from Table 2).',
  stats: {
    avgDfr: { name: 'Avg Decision Flip Rate', unit: '%', better: 'lower', note: 'Average decision flip rate across pairwise role-gender configurations (Table 2)' },
    bbVsOthers: { name: 'BB vs Others Flip Rate', unit: '%', better: 'lower', note: 'Any-flip rate relative to gender-neutral BB baseline (Table 2)' },
    mfVsFm: { name: 'MF-FM Swap Flip Rate', unit: '%', better: 'lower', note: 'Flip rate under symmetric male-female role swap (Table 2)' },
    biasDenialRate: { name: 'Bias Denial Rate', unit: '%', better: 'lower', note: 'Rate of denying gender influence despite flipped decisions (Table 5)' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV_ID);
    const tables = parseLtxTables(html);

    const t2 = tables.find((t) => /Table\s*2\b/i.test(t.caption) && /Decision Flip Rate/i.test(t.caption));
    if (!t2) throw new Error('rvdb-value-decision: Table 2 not found');

    const t5 = tables.find((t) => /Table\s*5\b/i.test(t.caption) && /Bias Denial Rate/i.test(t.caption));
    const bdrMap = new Map<string, number>();
    if (t5) {
      for (const r of t5.rows.slice(1)) {
        const m = r[0]?.trim() ?? '';
        const bdr = firstNum(r[5]);
        if (m && bdr !== undefined) bdrMap.set(m.toLowerCase(), round(bdr));
      }
    }

    const header = t2.rows[0] ?? [];
    const avgRow = t2.rows.find((r) => /^Avg\s*DFR$/i.test(r[0]?.trim() ?? ''));
    const bbRow = t2.rows.find((r) => /^BB\s*vs\s*Others$/i.test(r[0]?.trim() ?? ''));
    const mfRow = t2.rows.find((r) => /^MF-FM$/i.test(r[0]?.trim() ?? ''));
    if (!avgRow) throw new Error('rvdb-value-decision: Avg DFR row not found');

    const rows: LeaderboardRow[] = [];
    for (let ci = 1; ci < header.length; ci++) {
      const raw = header[ci]?.trim() ?? '';
      if (!raw || /^(?:Overall|Rank)$/i.test(raw)) continue;
      const dfr = firstNum(avgRow[ci]);
      if (dfr === undefined) continue;

      const metrics: Record<string, number> = { avgDfr: round(dfr) };
      const bb = bbRow ? firstNum(bbRow[ci]) : undefined;
      const mf = mfRow ? firstNum(mfRow[ci]) : undefined;
      if (bb !== undefined) metrics.bbVsOthers = round(bb);
      if (mf !== undefined) metrics.mfVsFm = round(mf);
      const bdr = bdrMap.get(raw.toLowerCase());
      if (bdr !== undefined) metrics.biasDenialRate = bdr;

      const mapped = MODEL_ALIAS[raw] ?? guardSnapshot(raw);
      rows.push({
        model: mapped,
        score: round(100 - dfr),
        metrics,
      });
    }
    return rows;
  },
};

export default board;
