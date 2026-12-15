import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, firstNum, guardSnapshot, isRefRow, parseLtxTables, round } from '../lib/boards/np-ax2-tables.ts';

const board: Leaderboard = {
  benchmark: 'secondchance',
  static: 'paper',
  url: 'https://arxiv.org/abs/2611.31586',
  feed: 'https://arxiv.org/html/2611.31586',
  terms: 'Tables 3 and 11 from the SecondChance paper (arXiv:2611.31586, CC BY 4.0).',
  headline: 'Complete recovery rate (scaled to percentage) under the plan-assisted (PA) condition, pooled over the evaluated checkpoints for each model from the 129-checkpoint study.',
  stats: {
    paMedianCallsTauBfcl: { name: 'Median PA calls per run, τ²-bench and BFCL with demonstrated fixes', unit: 'count', note: 'Table 11 reports the median for 37 diagnostic checkpoints rounded up to a whole call.' },
    paCallsPerRecoveryTauBfcl: { name: 'PA calls per recovery, τ²-bench and BFCL with demonstrated fixes', unit: 'count', note: 'Table 11 divides total calls by complete recoveries for the diagnostic subset of 37 checkpoints.' },
    paMedianCallsAppWorld: { name: 'Median PA calls per run, AppWorld with demonstrated fixes', unit: 'count', note: 'Table 11 reports the median for 20 diagnostic checkpoints rounded up to a whole call.' },
    paCallsPerRecoveryAppWorld: { name: 'PA calls per recovery, AppWorld with demonstrated fixes', unit: 'count', note: 'Table 11 divides total calls by complete recoveries for the diagnostic subset of 20 checkpoints.' },
    runsPerCondition: { name: 'Main study runs per condition', unit: 'count', note: 'Table 3 counts evaluated checkpoints per model and condition, with one run per cell.' },
    paCorrect: { name: 'PA Error Correction Rate', unit: '%' },
    uRecover: { name: 'Unprompted Recovery Rate', unit: '%' },
    nRecover: { name: 'Neutral Nudge Recovery Rate', unit: '%' },
    lRecover: { name: 'Localized Hint Recovery Rate', unit: '%' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml('2611.31586');
    const tables = parseLtxTables(html);
    const tbl = tables.find((t) => /Table\s+3\b/i.test(t.caption) && /129 checkpoints/i.test(t.caption));
    if (!tbl) throw new Error('SecondChance Table 3 not found');
    const diagnostic = tables.find(t => /^Table 11:/.test(t.caption) && t.caption.includes('57 checkpoints'));
    if (!diagnostic || diagnostic.rows[2]?.[11] !== 'Run' || diagnostic.rows[2]?.[21] !== 'Rec.') {
      throw new Error('Missing SecondChance call diagnostics');
    }
    const callsByName = new Map(diagnostic.rows.slice(3).map(row => [row[0], row]));
    const rows: LeaderboardRow[] = [];
    for (const r of tbl.rows) {
      const name = r[0]?.trim() ?? '';
      if (!name || /^Model$/i.test(name) || /^All\s+models/i.test(name) || isRefRow(name)) continue;
      const uR = firstNum(r[3]);
      const nR = firstNum(r[5]);
      const lR = firstNum(r[7]);
      const paC = firstNum(r[8]);
      const paR = firstNum(r[9]);
      if (paR === undefined) continue;
      const diagnosticRow = callsByName.get(name);
      if (!diagnosticRow || !/^\d+$/.test(r[1])) throw new Error('Missing SecondChance row for ' + name);
      const calls: Record<string, number> = {};
      const columns: Record<string, number> = {
        paMedianCallsTauBfcl: 11, paCallsPerRecoveryTauBfcl: 12,
        paMedianCallsAppWorld: 20, paCallsPerRecoveryAppWorld: 21,
      };
      for (const [key, column] of Object.entries(columns)) {
        const cell = diagnosticRow[column];
        if (cell === '-' || (column >= 20 && !cell && diagnosticRow[13] === '-')) continue;
        if (!/^\d+$/.test(cell)) throw new Error('Unexpected SecondChance diagnostic for ' + name);
        calls[key] = Number(cell);
      }
      rows.push({
        model: guardSnapshot(name),
        score: round(paR * 100, 1),
        metrics: {
          runsPerCondition: Number(r[1]),
          ...calls,
          ...(paC !== undefined ? { paCorrect: round(paC * 100, 1) } : {}),
          ...(uR !== undefined ? { uRecover: round(uR * 100, 1) } : {}),
          ...(nR !== undefined ? { nRecover: round(nR * 100, 1) } : {}),
          ...(lR !== undefined ? { lRecover: round(lR * 100, 1) } : {}),
        },
      });
    }
    return rows;
  },
};

export default board;
