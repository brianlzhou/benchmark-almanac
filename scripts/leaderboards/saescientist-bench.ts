import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, firstNum, guardSnapshot, isRefRow, parseLtxTables } from '../lib/boards/np-ax2-tables.ts';

const board: Leaderboard = {
  benchmark: 'saescientist-bench',
  static: 'paper',
  url: 'https://arxiv.org/abs/2609.09113',
  feed: 'https://arxiv.org/html/2609.09113',
  terms: 'Tables 1, 5 and 29 from the SAEScientist-Bench paper (arXiv:2609.09113, CC BY 4.0).',
  headline: 'Overall autonomous mechanistic interpretability score across 20 Gemma Scope SAE tasks.',
  stats: {
    sameChoice: { name: 'Same feature choice across three runs', unit: '%' },
    rankScore: { name: 'Feature Ranking Score', unit: '%' },
    activationScore: { name: 'Activation Score', unit: '%' },
    steeringScore: { name: 'Steering Score', unit: '%' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml('2609.09113');
    const tables = parseLtxTables(html);
    const tbl = tables.find((t) => /Table\s+1\b/i.test(t.caption) && /20 tasks/i.test(t.caption));
    if (!tbl) throw new Error('SAEScientist-Bench Table 1 not found');
    const tools = tables.find(t => /^Table 5:/.test(t.caption) && t.rows[0]?.[1] === 'Harness');
    const repeats = tables.find(t => /^Table 29:/.test(t.caption) && t.rows[1]?.[1] === 'across runs');
    if (!tools || !repeats) throw new Error('SAEScientist-Bench: missing configuration or repeat table');
    const harnesses = new Map(tools.rows.slice(1).map(r => [r[0], r[1]]));
    const consistency = new Map(repeats.rows.slice(2).map(r => [r[0], firstNum(r[1])]));
    const rows: LeaderboardRow[] = [];
    for (const r of tbl.rows) {
      const name = r[0]?.trim() ?? '';
      if (!name || /^Agent$|^Expert\b/i.test(name) || isRefRow(name)) continue;
      const overall = firstNum(r[1]);
      const rank = firstNum(r[3]);
      const act = firstNum(r[5]);
      const steer = firstNum(r[7]);
      if (overall === undefined) continue;
      const harness = harnesses.get(name);
      const sameChoice = consistency.get(name);
      if (!harness || sameChoice === undefined) throw new Error('SAEScientist-Bench: missing agent ' + name);
      // Table 1 explicitly labels ± as the standard deviation across three runs.
      const spreads: Record<string, number> = {};
      for (const [j, key] of ['scoreStd', 'rankScoreStd', 'activationScoreStd', 'steeringScoreStd'].entries()) {
        const sd = r[1 + 2 * j]?.match(/±\s*(\d+(?:\.\d+)?)$/);
        if (sd) spreads[key] = Number(sd[1]);
      }
      rows.push({
        model: guardSnapshot(name),
        harness,
        trials: 3,
        score: overall,
        metrics: {
          ...spreads,
          sameChoice,
          ...(rank !== undefined ? { rankScore: rank } : {}),
          ...(act !== undefined ? { activationScore: act } : {}),
          ...(steer !== undefined ? { steeringScore: steer } : {}),
        },
      });
    }
    return rows;
  },
};

export default board;
