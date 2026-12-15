// Parametric CAD Bench V1: original 10-cell agent/model comparison table in gNucleus's release post.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { tables, num } from '../lib/html.ts';

const PAGE = 'https://cadbench.ai/cad-bench/news/parametric-cad-bench';

const board: Leaderboard = {
  benchmark: 'parametric-cad-bench-v1',
  static: 'paper',
  url: PAGE,
  feed: `${PAGE} (V1 agent-model results table)`,
  terms: 'Public gNucleus release post. Benchmark Almanac credits gNucleus and links the source.',
  harnesses: 'system',
  reference: ['mini-swe-agent'],
  costPer: 'run',
  stats: {
    exceptions: { name: 'Exceptions', unit: 'count', better: 'lower' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const all = tables(await fetchText(PAGE));
    const mapTbl = all.find((t) => t[0]?.some((c) => c.text === 'Agent-Model-Combo'));
    const resTbl = all.find((t) => t[0]?.some((c) => c.text === 'Cell') && t[0]?.some((c) => c.text === 'Mean'));
    if (!mapTbl || !resTbl) throw new Error('Parametric CAD Bench V1 tables missing');
    const cellInfo = new Map<string, { agent: string; model: string }>();
    for (const r of mapTbl.slice(1)) {
      const combo = r[0]?.text.trim();
      const agent = r[1]?.text.trim();
      const model = r[2]?.text.trim();
      if (combo && agent && model) cellInfo.set(combo, { agent, model });
    }
    const rows: LeaderboardRow[] = [];
    for (const r of resTbl.slice(1)) {
      const cell = r[1]?.text.trim();
      const info = cell ? cellInfo.get(cell) : undefined;
      const mean = num(r[2]?.text);
      if (!info || mean === undefined) continue;
      const exceptions = num(r[3]?.text);
      const cost = num(r[4]?.text);
      rows.push({
        model: info.model,
        harness: info.agent,
        score: mean * 100,
        cost,
        metrics: exceptions !== undefined ? { exceptions } : undefined,
      });
    }
    if (!rows.length) throw new Error('Parametric CAD Bench V1 rows missing');
    return rows;
  },
};

export default board;
