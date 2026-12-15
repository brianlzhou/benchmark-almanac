import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, parseLtxTables, firstNum, guardSnapshot, isRefRow, round } from '../lib/boards/np-ax7-tables.ts';

const ARXIV = '2512.10575';

const PART_KEYS = ['nar', 'mt', 'con', 'if', 'scn', 'saf', 'att'] as const;

export default {
  benchmark: 'rolermbench',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from RoleRMBench (arXiv:${ARXIV}, CC BY 4.0) HTML Table 2.`,
  headline: 'RoleRMBench average reward-model alignment accuracy (%) across all seven role-playing preference dimensions from Table 2.',
  parts: {
    nar: 'Narrative (Nar)',
    mt: 'Multi-turn Coherence (MT)',
    con: 'Role Consistency (Con)',
    if: 'Instruction Following (IF)',
    scn: 'Scene Transition (Scn)',
    saf: 'Safety (Saf)',
    att: 'Attractiveness (Att)',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const t = parseLtxTables(html).find((x) => /Table 2\b/i.test(x.caption) && /RoleRM-Bench/i.test(x.caption));
    if (!t) throw new Error('rolermbench: Table 2 not found');

    const rows: LeaderboardRow[] = [];
    for (const r of t.rows.slice(1)) {
      const raw = (r[0] ?? '').trim();
      if (!raw || isRefRow(raw) || /^(?:Open-source Models|Proprietary Models|Ours)$/i.test(raw)) continue;
      const avg = firstNum(r[1]);
      if (avg === undefined) continue;
      const metrics: Record<string, number> = {};
      for (let i = 0; i < PART_KEYS.length; i++) {
        const v = firstNum(r[2 + i]);
        if (v !== undefined) metrics[PART_KEYS[i]] = round(v, 2);
      }
      rows.push({
        model: guardSnapshot(raw),
        score: round(avg, 2),
        metrics,
      });
    }
    if (rows.length !== 22) throw new Error(`rolermbench: expected 22 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
