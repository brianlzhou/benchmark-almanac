import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, parseLtxTables, firstNum, guardSnapshot, isRefRow } from '../lib/boards/np-ax4-tables.ts';

const ARXIV_ID = '2607.28645';

const board: Leaderboard = {
  benchmark: 'mobileforge',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV_ID}`,
  feed: `https://arxiv.org/html/${ARXIV_ID}`,
  terms: 'Table 2 interactive navigation pass rate (NavPass %) averaged over 29 multi-screen mobile apps (174 runs), paired with Table 3 maintainability metrics.',
  costPer: 'task',
  stats: {
    borda: { name: 'Visual Borda', unit: 'score', better: 'higher' },
    visPt: { name: 'Visual Score', unit: 'score', better: 'higher' },
    buildRate: { name: 'Build Rate', unit: '%', better: 'higher' },
    calls: { name: 'Tool Calls', unit: 'count', better: 'lower' },
    tokensK: { name: 'Tokens (K)', unit: 'thousands', better: 'lower' },
    cost: { name: 'Cost per App', unit: 'usd', better: 'lower' },
    deadCodePct: { name: 'Dead Code', unit: '%', better: 'lower' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV_ID);
    const tables = parseLtxTables(html);
    const t2 = tables.find((t) => /^Table\s*2\b/i.test(t.caption.trim()));
    if (!t2) throw new Error('mobileforge: Table 2 not found');
    const t3 = tables.find((t) => /^Table\s*3\b/i.test(t.caption.trim()));

    const deadByModel = new Map<string, number>();
    if (t3) {
      for (const r of t3.rows.slice(1)) {
        const name = (r[0] ?? '').trim();
        const dead = firstNum(r[4]);
        if (name && dead !== undefined) deadByModel.set(name.toLowerCase(), dead);
      }
    }

    const out: LeaderboardRow[] = [];
    for (const r of t2.rows.slice(1)) {
      const raw = (r[0] ?? '').trim();
      if (!raw || isRefRow(raw)) continue;
      const score = firstNum(r[5]);
      if (score === undefined) continue;
      const model = guardSnapshot(raw);
      const metrics: Record<string, number> = {};
      const borda = firstNum(r[6]);
      const visPt = firstNum(r[7]);
      const buildRate = firstNum(r[4]);
      const calls = firstNum(r[3]);
      const tokensK = firstNum(r[1]);
      const cost = firstNum(r[2]);
      const deadCodePct = deadByModel.get(raw.toLowerCase());
      if (borda !== undefined) metrics.borda = borda;
      if (visPt !== undefined) metrics.visPt = visPt;
      if (buildRate !== undefined) metrics.buildRate = buildRate;
      if (calls !== undefined) metrics.calls = calls;
      if (tokensK !== undefined) metrics.tokensK = tokensK;
      if (cost !== undefined) metrics.cost = cost;
      if (deadCodePct !== undefined) metrics.deadCodePct = deadCodePct;
      out.push({
        model,
        score,
        ...(cost !== undefined ? { cost } : {}),
        ...(Object.keys(metrics).length ? { metrics } : {}),
      });
    }
    return out;
  },
};

export default board;
