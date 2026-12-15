import type { Leaderboard, LeaderboardRow } from "./types.ts";
import { cleanModel, findTable, firstNum, fetchHtml, guardSnapshot, parseLtxTables } from "../lib/boards/np-ax3-tables.ts";

const ARXIV = "2607.03614";

function parseCi(cell: string | undefined): [number, number] | null {
  if (!cell) return null;
  const m = cell.match(/\[\s*([0-9]+(?:\.[0-9]+)?)\s*,\s*([0-9]+(?:\.[0-9]+)?)\s*\]/);
  return m ? [Number(m[1]), Number(m[2])] : null;
}

export default {
  benchmark: "ideal-bench",
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Overall 3D indoor layout score (%) from Table 2 with 95% bootstrap confidence intervals from Table 13 of IDEAL-Bench (arXiv:${ARXIV}).`,
  static: "paper",
  headline: "Overall score (%) averaged across 11 geometric and layout validity metrics on 1,000 scenes",
  stats: {
    geoScore: { name: "Geometric Score", unit: "%" },
    rta: { name: "Render-to-Actual (RTA)", unit: "%" },
    psr: { name: "Parse Success Rate", unit: "%" },
    nor: { name: "Non-Overlap Rate", unit: "%" },
    ibr: { name: "In-Bounds Rate", unit: "%" },
    rr: { name: "Recognition Recall", unit: "%" },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchHtml(`https://arxiv.org/html/${ARXIV}`);
    const tables = parseLtxTables(html);
    const t2 = findTable(tables, /^Table\s+2\b/i);
    const t13 = findTable(tables, /^Table\s+13\b/i);
    const cis = new Map<string, [number, number]>();
    for (const r of t13.rows.slice(2)) {
      const m = cleanModel(r[0]);
      const ci = parseCi(r[1]);
      if (m && ci) cis.set(m.toLowerCase(), ci);
    }
    const rows: LeaderboardRow[] = [];
    for (const r of t2.rows.slice(2)) {
      const raw = cleanModel(r[0]);
      const score = firstNum(r[1]);
      if (!raw || score == null) continue;
      const ci =
        cis.get(raw.toLowerCase()) ??
        cis.get(raw.replace(/-A\d+B-Instruct$|-Instruct$/i, "").toLowerCase());
      const metrics: Record<string, number> = {};
      const geo = firstNum(r[3]);
      const rta = firstNum(r[4]);
      const psr = firstNum(r[5]);
      const nor = firstNum(r[6]);
      const ibr = firstNum(r[7]);
      const rr = firstNum(r[11]);
      if (geo != null) metrics.geoScore = geo;
      if (rta != null) metrics.rta = rta;
      if (psr != null) metrics.psr = psr;
      if (nor != null) metrics.nor = nor;
      if (ibr != null) metrics.ibr = ibr;
      if (rr != null) metrics.rr = rr;
      const model = guardSnapshot(raw);
      rows.push(ci ? { model, score, low: ci[0], high: ci[1], metrics } : { model, score, metrics });
    }
    return rows;
  },
} satisfies Leaderboard;
