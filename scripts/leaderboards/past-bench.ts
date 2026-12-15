import type { LeaderboardRow, Leaderboard } from './types.ts';
import {
  cleanModel,
  fetchArxivHtml,
  firstNum,
  parseLtxTables,
  round2,
} from '../lib/boards/np-ax3-tables.ts';

const ARXIV_ID = '2608.04003';

const leaderboard: Leaderboard = {
  benchmark: 'past-bench',
  url: `https://arxiv.org/abs/${ARXIV_ID}`,
  feed: `https://arxiv.org/html/${ARXIV_ID}`,
  static: 'paper',
  harnesses: 'system',
  reference: ['Hermes'],
  headline: 'Overall persistence-on (w/ evolve) score (%) with the Hermes agent across 204 episodes (Table 2)',
  terms: `Scores parsed from Table 2 and Table 12 of the PAST-Bench paper (arXiv:${ARXIV_ID}, CC BY 4.0).`,
  parts: {
    memory: { name: 'Memory', note: 'Memory capability score with persistence on (%)' },
    procedural: { name: 'Procedural', note: 'Procedural reuse score with persistence on (%)' },
    info: { name: 'Info', note: 'Information gathering score with persistence on (%)' },
    update: { name: 'Update', note: 'State update score with persistence on (%)' },
  },
  stats: {
    withoutEvolve: { name: 'w/o Evolve', note: 'Overall score with persistence off (%)', unit: '%', better: 'higher' },
    mechScore: { name: 'Mechanism', note: 'Persistence mechanism score (%)', unit: '%', better: 'higher' },
    avgTokensPerEp: { name: 'Tokens/Ep', note: 'Mean total tokens per episode', unit: 'tokens', better: 'lower' },
    wallTimeSec: { name: 'Wall Time', note: 'Mean wall-clock time per episode (seconds)', unit: 'seconds', better: 'lower' },
  },
  async fetch() {
    const html = await fetchArxivHtml(ARXIV_ID);
    const tables = parseLtxTables(html);
    const tMain = tables.find((t) => /Table\s+2\b/i.test(t.caption) && t.rows.some((r) => /w\/\s*evolve/i.test(r.join(' '))));
    if (!tMain) throw new Error('past-bench: Table 2 not found');

    const tCost = tables.find((t) => /Table\s+12\b/i.test(t.caption) && t.rows.some((r) => /Tokens\/ep/i.test(r.join(' '))));
    const costByModel = new Map<string, { tokens?: number; sec?: number }>();
    if (tCost) {
      for (const r of tCost.rows) {
        if (r.length < 4) continue;
        if ((r[0] ?? '').trim() !== 'Hermes') continue;
        const m = cleanModel(r[1] ?? '');
        const tok = firstNum(r[2] ?? '');
        const sec = firstNum(r[3] ?? '');
        if (m) costByModel.set(m.toLowerCase(), { tokens: tok, sec });
      }
    }

    const out: LeaderboardRow[] = [];
    let currentModel = '';
    let woOverall: number | undefined;

    for (const r of tMain.rows) {
      if (r.length < 8) continue;
      const c0 = cleanModel(r[0] ?? '');
      if (/^model$/i.test(c0)) continue;
      if (c0) {
        currentModel = c0;
        woOverall = undefined;
      }
      if (!currentModel) continue;
      const state = (r[1] ?? '').trim();
      if (/^w\/o\s+evolve$/i.test(state)) {
        const v = firstNum(r[6] ?? '');
        if (v !== undefined) woOverall = round2(v * 100);
      } else if (/^w\/\s+evolve$/i.test(state)) {
        const overall = firstNum(r[6] ?? '');
        if (overall === undefined) continue;
        const metrics: Record<string, number> = {};
        const mem = firstNum(r[2] ?? '');
        const proc = firstNum(r[3] ?? '');
        const info = firstNum(r[4] ?? '');
        const upd = firstNum(r[5] ?? '');
        const mech = firstNum(r[7] ?? '');
        if (mem !== undefined) metrics.memory = round2(mem * 100);
        if (proc !== undefined) metrics.procedural = round2(proc * 100);
        if (info !== undefined) metrics.info = round2(info * 100);
        if (upd !== undefined) metrics.update = round2(upd * 100);
        if (woOverall !== undefined) metrics.withoutEvolve = woOverall;
        if (mech !== undefined) metrics.mechScore = round2(mech * 100);
        const c = costByModel.get(currentModel.toLowerCase());
        if (c?.tokens !== undefined) metrics.avgTokensPerEp = Math.round(c.tokens);
        if (c?.sec !== undefined) metrics.wallTimeSec = round2(c.sec);

        out.push({
          model: currentModel,
          harness: 'Hermes',
          score: round2(overall * 100),
          metrics,
        });
      }
    }
    return out;
  },
};

export default leaderboard;
