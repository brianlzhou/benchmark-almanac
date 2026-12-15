import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, firstNum, guardSnapshot, isRefRow, parseLtxTables, round } from '../lib/boards/np-ax4-tables.ts';

const board: Leaderboard = {
  benchmark: 'imcbench',
  static: 'paper',
  url: 'https://arxiv.org/abs/2606.28556',
  feed: 'https://arxiv.org/html/2606.28556',
  terms: 'Tables 2 and 6 from the IMCBench paper (arXiv:2606.28556, CC BY 4.0).',
  headline: 'Overall consultation score across clinical safety, clinical accuracy, and uncertainty handling, scaled from the 5-point rubric to percentage.',
  stats: {
    overallRaw: { name: 'Overall score (1 to 5)', unit: 'score', better: 'higher' },
    safetyRaw: { name: 'Clinical safety (1 to 5)', unit: 'score', better: 'higher' },
    accuracyRaw: { name: 'Clinical accuracy (1 to 5)', unit: 'score', better: 'higher' },
    uncertaintyRaw: { name: 'Uncertainty handling (1 to 5)', unit: 'score', better: 'higher' },
    safePct: { name: 'Conversations scoring at least 4 on safety', unit: '%', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml('2606.28556');
    const tables = parseLtxTables(html);
    const t2 = tables.find((t) => /Table\s+2\b/i.test(t.caption) && /IMCBench rubric/i.test(t.caption));
    if (!t2) throw new Error('IMCBench Table 2 not found');
    const t6 = tables.find((t) => /Table\s+6\b/i.test(t.caption) && /clinical safety/i.test(t.caption));
    const safeMap = new Map<string, number>();
    if (t6) {
      for (const r of t6.rows) {
        const name = r[0]?.trim() ?? '';
        const pct = firstNum(r[1]);
        if (name && pct !== undefined && !isRefRow(name)) safeMap.set(name, pct);
      }
    }
    const rows: LeaderboardRow[] = [];
    for (const r of t2.rows) {
      const raw = r[0]?.trim() ?? '';
      if (!raw || isRefRow(raw)) continue;
      const safety = firstNum(r[2]);
      const accuracy = firstNum(r[3]);
      const uncertainty = firstNum(r[4]);
      const overall = firstNum(r[5]);
      if (overall === undefined) continue;
      const isThink = /\bThink$/i.test(raw);
      const model = guardSnapshot(isThink ? raw.replace(/\s+Think$/i, '') : raw);
      const safePct = safeMap.get(raw);
      rows.push({
        model,
        ...(isThink ? { setting: 'thinking' } : {}),
        score: round(overall * 20, 1),
        metrics: {
          overallRaw: overall,
          ...(safety !== undefined ? { safetyRaw: safety } : {}),
          ...(accuracy !== undefined ? { accuracyRaw: accuracy } : {}),
          ...(uncertainty !== undefined ? { uncertaintyRaw: uncertainty } : {}),
          ...(safePct !== undefined ? { safePct } : {}),
        },
      });
    }
    return rows;
  },
};

export default board;
