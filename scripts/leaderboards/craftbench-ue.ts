import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, parseLtxTables, guardSnapshot, isRefRow, round } from '../lib/boards/np-ax1-tables.ts';

const ARXIV = '2609.23142';

function parseSolved(cell: string | undefined): { k: number; pct: number } | undefined {
  const m = (cell ?? '').match(/(\d+)\/(\d+)\s*\((\d+(?:\.\d+)?)%\)/);
  if (!m) return undefined;
  return { k: Number(m[1]), pct: Number(m[3]) };
}

export default {
  benchmark: 'craftbench-ue',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from CraftBench-UE (arXiv:${ARXIV}) HTML Table 6.`,
  headline: 'CraftBench-UE overall full-task completion rate (%) within 40 minutes across all 70 tasks (33 C++, 25 Blueprint, 12 Python) under MCP1 and MCP2 from Table 6, with C++-only File/shell baseline in stats.',
  parts: {
    cpp: 'C++ (33 tasks)',
    bp: 'Blueprint (25 tasks)',
    python: 'Python (12 tasks)',
  },
  stats: {
    fileShellCpp: { name: 'C++ File/shell baseline', unit: '%', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const t6s = parseLtxTables(html).filter((x) => /Table 6\b/i.test(x.caption));
    if (t6s.length < 3) throw new Error(`craftbench-ue: expected 3 Table 6 sub-tables, got ${t6s.length}`);
    const [tCpp, tBp, tPy] = t6s;

    type Rec = { cpp?: { k: number; pct: number }; bp?: { k: number; pct: number }; py?: { k: number; pct: number }; fsCpp?: number };
    const data = new Map<string, { MCP1: Rec; MCP2: Rec }>();
    const ensure = (m: string) => {
      let v = data.get(m);
      if (!v) { v = { MCP1: {}, MCP2: {} }; data.set(m, v); }
      return v;
    };

    for (const r of tCpp.rows.slice(1)) {
      const name = (r[0] ?? '').trim();
      if (!name || isRefRow(name) || /^C\+\+$/i.test(name)) continue;
      const fs = parseSolved(r[1]);
      const m1 = parseSolved(r[2]);
      const m2 = parseSolved(r[3]);
      if (!m1 && !m2) continue;
      const rec = ensure(name);
      if (m1) { rec.MCP1.cpp = m1; if (fs) rec.MCP1.fsCpp = fs.pct; }
      if (m2) { rec.MCP2.cpp = m2; if (fs) rec.MCP2.fsCpp = fs.pct; }
    }
    for (const r of tBp.rows.slice(1)) {
      const name = (r[0] ?? '').trim();
      if (!name || isRefRow(name) || /^BP$/i.test(name)) continue;
      const m1 = parseSolved(r[1]);
      const m2 = parseSolved(r[2]);
      if (!m1 && !m2) continue;
      const rec = ensure(name);
      if (m1) rec.MCP1.bp = m1;
      if (m2) rec.MCP2.bp = m2;
    }
    for (const r of tPy.rows.slice(1)) {
      const name = (r[0] ?? '').trim();
      if (!name || isRefRow(name) || /^Python$/i.test(name)) continue;
      const m1 = parseSolved(r[1]);
      const m2 = parseSolved(r[2]);
      if (!m1 && !m2) continue;
      const rec = ensure(name);
      if (m1) rec.MCP1.py = m1;
      if (m2) rec.MCP2.py = m2;
    }

    const rows: LeaderboardRow[] = [];
    for (const [name, surfaces] of data) {
      for (const setting of ['MCP1', 'MCP2'] as const) {
        const rec = surfaces[setting];
        if (!rec.cpp || !rec.bp || !rec.py) continue;
        const overall = round(((rec.cpp.k + rec.bp.k + rec.py.k) / 70) * 100, 1);
        const metrics: Record<string, number> = {
          cpp: round(rec.cpp.pct, 1),
          bp: round(rec.bp.pct, 1),
          python: round(rec.py.pct, 1),
          ...(rec.fsCpp !== undefined ? { fileShellCpp: round(rec.fsCpp, 1) } : {}),
        };
        rows.push({ model: guardSnapshot(name), score: overall, setting, metrics });
      }
    }
    if (rows.length < 14) throw new Error(`craftbench-ue: expected >=14 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
