import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { cleanCell, parseMdTables, firstNum, guardSnapshot, isRefRow } from '../lib/boards/np-r1-tables.ts';

const REPO = 'https://github.com/BarryQ/CypherTurn';
const FEED = 'https://raw.githubusercontent.com/BarryQ/CypherTurn/main/README.md';
const pct = (v: number) => Math.round(v * 1000) / 10;

export default {
  benchmark: 'cypherturn',
  static: 'paper',
  url: REPO,
  feed: FEED,
  terms: 'Evaluation scores reported in the official CypherTurn repository README (arXiv:2609.36987).',
  headline: 'Guided turn-level Cypher Execution Accuracy (EX, %) across 5,927 multi-turn knowledge-graph queries from the official CypherTurn README, with Agentic EX and Session Exact Match (SEM) in stats.',
  stats: {
    agenticEx: { name: 'Agentic x3 Execution Accuracy (EX)', unit: '%', better: 'higher' },
    guidedSem: { name: 'Guided Session Exact Match (SEM)', unit: '%', better: 'higher' },
    agenticSem: { name: 'Agentic Session Exact Match (SEM)', unit: '%', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const md = await fetchText(FEED);
    const tables = parseMdTables(md);
    const t = tables.find(
      (g) => g.length >= 10 && /^Model$/i.test(cleanCell(g[0]?.[0] ?? '')) && /Guided EX/i.test(cleanCell(g[0]?.[1] ?? '')) && /Agentic/i.test(cleanCell(g[0]?.[3] ?? '')),
    );
    if (!t) throw new Error('cypherturn: main results table not found');
    const rows: LeaderboardRow[] = [];
    for (const r of t.slice(1)) {
      const model = guardSnapshot(r[0] ?? '');
      if (!model || isRefRow(model)) continue;
      const gex = firstNum(r[1]);
      if (gex === undefined) continue;
      const metrics: Record<string, number> = {};
      const gsem = firstNum(r[2]); if (gsem !== undefined) metrics.guidedSem = pct(gsem);
      const aex = firstNum(r[3]); if (aex !== undefined) metrics.agenticEx = pct(aex);
      const asem = firstNum(r[4]); if (asem !== undefined) metrics.agenticSem = pct(asem);
      rows.push({ model, score: pct(gex), metrics });
    }
    if (rows.length < 10) throw new Error(`cypherturn: expected >=10 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
