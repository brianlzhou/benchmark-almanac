import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, firstNum, isRefRow, parseLtxTables } from '../lib/boards/np-ax5-tables.ts';

const board: Leaderboard = {
  benchmark: 'feynmanbench',
  static: 'paper',
  url: 'https://arxiv.org/abs/2604.03893',
  feed: 'https://arxiv.org/html/2604.03893',
  terms: 'Tables 2 and 3 from the FeynmanBench paper (arXiv:2604.03893, CC BY 4.0).',
  headline: 'Mean unconditional pass rate (%) across all five diagrammatic physics checkpoints (CP1 to CP5) for the 15 models evaluated on the full benchmark (N >= 1,800 diagrams), excluding four budget-capped subset runs.',
  parts: {
    cp1: 'CP1 Vertex Inventory',
    cp2: 'CP2 Propagator Types',
    cp3: 'CP3 Topological Connectivity',
    cp4: 'CP4 Momentum Routing',
    cp5: 'CP5 Scattering Amplitude',
  },
  stats: {
    diagrams: { name: 'Diagrams evaluated', unit: 'count' },
    cp4A1: { name: 'CP4 topology A1 pass rate', unit: '%', better: 'higher' },
    cp4A2: { name: 'CP4 topology A2 pass rate', unit: '%', better: 'higher' },
    cp4A3: { name: 'CP4 topology A3 pass rate', unit: '%', better: 'higher' },
    cp4A4: { name: 'CP4 topology A4 pass rate', unit: '%', better: 'higher' },
    cp4A5: { name: 'CP4 topology A5 pass rate', unit: '%', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml('2604.03893');
    const tables = parseLtxTables(html);
    const t = tables.find((x) => /Table\s+2\b/i.test(x.caption) && /Overall checkpoint pass rates/i.test(x.caption));
    if (!t) throw new Error('FeynmanBench Table 2 not found');

    const topology = tables.find((x) => /^Table 3\b.*CP4 pass rates/.test(x.caption) &&
      x.rows[0]?.join('|') === 'Model|A1|A2|A3|A4|A5|Overall');
    const rows: LeaderboardRow[] = [];
    for (const r of t.rows.slice(1)) {
      const name = r[0]?.trim() ?? '';
      if (!name || isRefRow(name)) continue;
      const n = firstNum(r[1]);
      if (n === undefined || n < 1800) continue;
      const cp1 = firstNum(r[2]);
      const cp2 = firstNum(r[3]);
      const cp3 = firstNum(r[4]);
      const cp4 = firstNum(r[5]);
      const cp5 = firstNum(r[6]);
      const score = firstNum(r[7]);
      if (score === undefined) continue;
      // A partial Kimi K2.5 result has the same normalized name and a different overall CP4.
      const detail = topology?.rows.filter((row) => row[0] === name && row[6] === r[5]);
      const breakdown: Record<string, number> = {};
      if (detail?.length === 1) {
        for (let c = 1; c <= 5; c++) {
          const v = detail[0][c];
          if (/^\d+(?:\.\d+)?$/.test(v)) breakdown['cp4A' + c] = Number(v);
        }
      }
      rows.push({
        model: name,
        score,
        metrics: {
          diagrams: n,
          ...breakdown,
          ...(cp1 !== undefined ? { cp1 } : {}),
          ...(cp2 !== undefined ? { cp2 } : {}),
          ...(cp3 !== undefined ? { cp3 } : {}),
          ...(cp4 !== undefined ? { cp4 } : {}),
          ...(cp5 !== undefined ? { cp5 } : {}),
        },
      });
    }
    return rows;
  },
};

export default board;
