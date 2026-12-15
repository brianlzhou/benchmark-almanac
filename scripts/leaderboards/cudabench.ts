import type { Leaderboard, LeaderboardRow } from "./types.ts";
import { fetchArxivHtml, parseLtxTables, firstNum, guardSnapshot, isRefRow, round } from "../lib/boards/np-ax6-tables.ts";

const ARXIV = "2603.02236";

export default {
  benchmark: "cudabench",
  static: "paper",
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from CUDABench (arXiv:${ARXIV}) HTML Table 2.`,
  headline: "CUDABench unweighted mean Pass@1 kernel score (%) across Level 1, Level 2, and Level 3 difficulty tiers from Table 2, with mean Pass@3 score in stats.",
  parts: {
    level1: "Level 1 Pass@1 Score",
    level2: "Level 2 Pass@1 Score",
    level3: "Level 3 Pass@1 Score",
  },
  stats: {
    passAt3: { name: "Mean Pass@3 Score", unit: "%", better: "higher" },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const t = parseLtxTables(html).find((x) => /Table 2\b/i.test(x.caption) && /CUDABench/i.test(x.caption));
    if (!t) throw new Error("cudabench: Table 2 not found");
    const byModel = new Map<string, { l1?: number; l2?: number; l3?: number; p3: number[] }>();
    for (const r of t.rows.slice(2)) {
      const ds = (r[0] ?? "").trim();
      const raw = (r[1] ?? "").trim();
      if (!raw || isRefRow(raw)) continue;
      const s1 = firstNum(r[4]), s3 = firstNum(r[7]);
      if (s1 === undefined) continue;
      let rec = byModel.get(raw);
      if (!rec) { rec = { p3: [] }; byModel.set(raw, rec); }
      if (/Level 1/i.test(ds)) rec.l1 = s1;
      else if (/Level 2/i.test(ds)) rec.l2 = s1;
      else if (/Level 3/i.test(ds)) rec.l3 = s1;
      if (s3 !== undefined) rec.p3.push(s3);
    }
    const rows: LeaderboardRow[] = [];
    for (const [raw, rec] of byModel) {
      if (rec.l1 === undefined || rec.l2 === undefined || rec.l3 === undefined) continue;
      let model = raw;
      let setting: string | undefined;
      if (/^GPT-5\.2\s*\(High\)$/i.test(raw)) { model = "GPT-5.2"; setting = "high"; }
      else if (/^Claude\s+4\.5\s+Sonnet$/i.test(raw)) model = "Claude Sonnet 4.5";
      const metrics: Record<string, number> = {
        level1: round(rec.l1, 1),
        level2: round(rec.l2, 1),
        level3: round(rec.l3, 1),
      };
      if (rec.p3.length === 3) metrics.passAt3 = round((rec.p3[0] + rec.p3[1] + rec.p3[2]) / 3, 2);
      rows.push({
        model: guardSnapshot(model),
        ...(setting ? { setting } : {}),
        score: round((rec.l1 + rec.l2 + rec.l3) / 3, 2),
        metrics,
      });
    }
    if (rows.length < 7) throw new Error(`cudabench: expected >=7 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
