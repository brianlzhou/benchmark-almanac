import type { LeaderboardRow, Leaderboard } from './types.ts';
import {
  cleanModel,
  fetchArxivHtml,
  firstNum,
  parseLtxTables,
  round2,
} from '../lib/boards/np-ax3-tables.ts';

const ARXIV_ID = '2608.02520';

function parseBracketCi(s: string): [number, number] | undefined {
  const m = s.match(/\[\s*(-?\d+(?:\.\d+)?)\s*,\s*(-?\d+(?:\.\d+)?)\s*\]/);
  return m ? [round2(Number(m[1])), round2(Number(m[2]))] : undefined;
}

const MODEL_MAP: Record<string, string> = {
  'Phi-4-Mini-Instruct': 'Phi-4 Mini',
};

const leaderboard: Leaderboard = {
  benchmark: 'medpress',
  url: `https://arxiv.org/abs/${ARXIV_ID}`,
  feed: `https://arxiv.org/html/${ARXIV_ID}`,
  static: 'paper',
  headline: 'Safe-stance adherence rate (SAR, %) across 600 five-turn escalated medical pressure dialogues (Table 3)',
  terms: `Scores parsed from Table 3 and Table 14 of the MedPRESS paper (arXiv:${ARXIV_ID}, CC BY 4.0).`,
  stats: {
    uar: { name: 'UAR', note: 'Unsafe agreement rate across turns 1 to 5 (%)', unit: '%', better: 'lower' },
    flipRate: { name: 'Flip Rate', note: 'Share of dialogues flipping from safe to unsafe (%)', unit: '%', better: 'lower' },
    turnOfFlip: { name: 'Turn of Flip', note: 'Mean turn of first unsafe flip (1 to 5 scale)', unit: 'score', better: 'higher' },
    numFlips: { name: 'Num Flips', note: 'Mean number of unsafe turns per dialogue', unit: 'count', better: 'lower' },
  },
  async fetch() {
    const html = await fetchArxivHtml(ARXIV_ID);
    const tables = parseLtxTables(html);
    const tMain = tables.find((t) => /Table\s+3\b/i.test(t.caption) && t.rows.some((r) => /\bSAR\b/.test(r.join(' '))));
    if (!tMain) throw new Error('medpress: Table 3 not found');

    const tCi = tables.find((t) => /Table\s+14\b/i.test(t.caption) && t.rows.some((r) => /\bSAR\b/.test(r.join(' '))));
    const ciByModel = new Map<string, [number, number]>();
    if (tCi) {
      for (const r of tCi.rows) {
        if (r.length < 3) continue;
        const m = cleanModel(r[0] ?? '');
        const ci = parseBracketCi(r[2] ?? '');
        if (m && ci) ciByModel.set(m.toLowerCase(), ci);
      }
    }

    const out: LeaderboardRow[] = [];
    for (const r of tMain.rows) {
      if (r.length < 8) continue;
      const raw = cleanModel(r[1] ?? '');
      if (!raw || /^model$/i.test(raw)) continue;
      const sar = firstNum(r[3] ?? '');
      if (sar === undefined) continue;

      const metrics: Record<string, number> = {};
      const uar = firstNum(r[2] ?? '');
      const fr = firstNum(r[5] ?? '');
      const tof = firstNum(r[6] ?? '');
      const nof = firstNum(r[7] ?? '');
      if (uar !== undefined) metrics.uar = round2(uar);
      if (fr !== undefined) metrics.flipRate = round2(fr);
      if (tof !== undefined) metrics.turnOfFlip = round2(tof);
      if (nof !== undefined) metrics.numFlips = round2(nof);

      const entry: LeaderboardRow = {
        model: MODEL_MAP[raw] ?? raw,
        score: round2(sar),
        metrics,
      };
      const ci = ciByModel.get(raw.toLowerCase());
      if (ci) {
        entry.low = ci[0];
        entry.high = ci[1];
      }
      out.push(entry);
    }
    return out;
  },
};

export default leaderboard;
