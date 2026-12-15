import type { Leaderboard, LeaderboardRow } from "./types.ts";
import { fetchArxivHtml, parseLtxTables, firstNum, guardSnapshot, round } from "../lib/boards/np-ax7-tables.ts";

const ARXIV = "2512.04111";

// Tables 2 and 8 report usage by condition for the Claude-Sonnet-4 baseline only (§5.1).
const difficulty = ["Easy", "Medium", "Hard", "Overall"];
const tracks = ["SDE", "MLE", "DS"];
const usage: NonNullable<Leaderboard["stats"]> = {};
for (const scope of [...difficulty, ...tracks]) {
  for (const c of ["C0", "C1"]) {
    const key = c.toLowerCase() + scope;
    usage[key + "Seconds"] = {
      name: c + " " + scope + " completion time", unit: "seconds", better: "lower",
      note: tracks.includes(scope) ? "Table 8 reports much shorter track times than Table 2 reports by difficulty." : "Table 2 reports completion time with a 60-minute timeout.",
    };
    usage[key + "TokensM"] = { name: c + " " + scope + " total tokens", unit: "millions", better: "lower" };
  }
}

export default {
  benchmark: "centaureval",
  static: "paper",
  harnesses: "system",
  reference: ["Copilot"],
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from CentaurEval (arXiv:${ARXIV}, arXiv.org perpetual non-exclusive license) HTML Tables 1, 2, 3, 6, 7 and 8.`,
  headline: "CentaurEval fully autonomous (C0) Overall Pass@1 (%) in Copilot Agent mode from Table 1, with difficulty and professional track Pass@1 in parts and C0 Pass@10, Partial Pass@1, and researcher-assisted C1 metrics in stats.",
  parts: {
    easy: { name: "Easy", group: "Difficulty" },
    medium: { name: "Medium", group: "Difficulty" },
    hard: { name: "Hard", group: "Difficulty" },
    sde: { name: "SDE", group: "Track" },
    mle: { name: "MLE", group: "Track" },
    ds: { name: "DS", group: "Track" },
  },
  stats: {
    ...usage,
    passAt10: { name: "C0 Overall Pass@10", unit: "%", better: "higher" },
    partialPassAt1: { name: "C0 Partial Pass@1", unit: "%", better: "higher" },
    partialPassAt10: { name: "C0 Partial Pass@10", unit: "%", better: "higher" },
    c1PassAt1: { name: "C1 Minimal-Intervention Pass@1", unit: "%", better: "higher" },
    c1PassAt10: { name: "C1 Minimal-Intervention Pass@10", unit: "%", better: "higher" },
    c1PartialPassAt1: { name: "C1 Minimal-Intervention Partial Pass@1", unit: "%", better: "higher" },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const tables = parseLtxTables(html);
    const t1 = tables.find((x) => /Table 1\b/i.test(x.caption) && /CentaurEval/i.test(x.caption));
    const t6 = tables.find((x) => /Table 6\b/i.test(x.caption) && /difficulty levels/i.test(x.caption));
    const t7 = tables.find((x) => /Table 7\b/i.test(x.caption) && /professional tracks/i.test(x.caption));
    if (!t1) throw new Error("centaureval: Table 1 not found");

    // Header row 0 has model names at odd column indices 1, 3, 5, 7, 9 (colspan=2 each: C0, C1)
    const modelCols: { name: string; c0: number; c1: number }[] = [];
    const hdr = t1.rows[0] ?? [];
    for (let ci = 1; ci < hdr.length; ci++) {
      const m = (hdr[ci] ?? "").trim();
      if (m) modelCols.push({ name: m, c0: ci, c1: ci + 1 });
    }
    if (modelCols.length < 5) throw new Error(`centaureval: expected 5 model columns in Table 1, got ${modelCols.length}`);

    const findRow = (tbl: typeof t1, label: RegExp) => tbl.rows.find((r) => label.test(r[0] ?? ""));
    const rP1 = findRow(t1, /^Overall Pass@1\b/i);
    const rP10 = findRow(t1, /^Overall Pass@10\b/i);
    const rPP1 = findRow(t1, /^Partial Pass@1\b/i);
    const rPP10 = findRow(t1, /^Partial Pass@10\b/i);
    if (!rP1) throw new Error("centaureval: Overall Pass@1 row not found");

    const sectionPass1 = (tbl: typeof t1 | undefined, sections: Record<string, string>) => {
      const out = new Map<string, string[]>();
      if (!tbl) return out;
      let cur = "";
      for (const r of tbl.rows.slice(2)) {
        const c0 = (r[0] ?? "").trim();
        if (c0 in sections) { cur = sections[c0]; continue; }
        if (cur && /^Overall Pass@1\b/i.test(c0)) out.set(cur, r);
      }
      return out;
    };

    const diffRows = sectionPass1(t6, { Easy: "easy", Medium: "medium", Hard: "hard" });
    const trackRows = sectionPass1(t7, { SDE: "sde", MLE: "mle", DS: "ds" });

    const rows: LeaderboardRow[] = [];
    for (const mc of modelCols) {
      const score = firstNum(rP1[mc.c0]);
      if (score === undefined) continue;
      const metrics: Record<string, number> = {};
      const p10 = firstNum(rP10?.[mc.c0]); if (p10 !== undefined) metrics.passAt10 = round(p10, 2);
      const pp1 = firstNum(rPP1?.[mc.c0]); if (pp1 !== undefined) metrics.partialPassAt1 = round(pp1, 2);
      const pp10 = firstNum(rPP10?.[mc.c0]); if (pp10 !== undefined) metrics.partialPassAt10 = round(pp10, 2);
      const c1p1 = firstNum(rP1[mc.c1]); if (c1p1 !== undefined) metrics.c1PassAt1 = round(c1p1, 2);
      const c1p10 = firstNum(rP10?.[mc.c1]); if (c1p10 !== undefined) metrics.c1PassAt10 = round(c1p10, 2);
      const c1pp1 = firstNum(rPP1?.[mc.c1]); if (c1pp1 !== undefined) metrics.c1PartialPassAt1 = round(c1pp1, 2);
      for (const [k, dr] of [...diffRows.entries(), ...trackRows.entries()]) {
        const v = firstNum(dr[mc.c0]);
        if (v !== undefined) metrics[k] = round(v, 2);
      }
      let bounds: Pick<LeaderboardRow, "low" | "high"> = {};
      if (mc.name === "Claude-Sonnet-4") {
        const byLevel = tables.find((x) => /^Table 2\b/.test(x.caption) && x.rows[0]?.includes("Overall"));
        const byTrack = tables.find((x) => /^Table 8\b/.test(x.caption) && x.rows[0]?.[0] === "SDE");
        const ci = tables.find((x) => /^Table 3\b/.test(x.caption) && x.caption.includes(mc.name));
        if (!byLevel || !byTrack || !ci) throw new Error("CentaurEval Claude-Sonnet-4 comparisons missing");
        for (const condition of ["C0", "C1"]) {
          const key = condition.toLowerCase();
          const put = (scope: string, col: number, time: string[], tokens: string[]) => {
            if (col < 1 || !/^\d+$/.test(time[col]) || !/^\d+\.\d+$/.test(tokens[col])) {
              throw new Error("Invalid CentaurEval usage for " + condition + " " + scope);
            }
            metrics[key + scope + "Seconds"] = Number(time[col]);
            metrics[key + scope + "TokensM"] = Number(tokens[col]);
          };
          for (const scope of difficulty) {
            const start = byLevel.rows[0].indexOf(scope);
            const col = byLevel.rows[1].findIndex((v, i) => i >= start && i < start + 4 && v.replace(/\s/g, "") === condition);
            put(scope, col, findRow(byLevel, /^Time$/) ?? [], findRow(byLevel, /^Tokens$/) ?? []);
          }
          for (const scope of tracks) {
            const start = byTrack.rows.findIndex((r) => r[0] === scope);
            const block = byTrack.rows.slice(start, start + 5);
            const col = block[0]?.findIndex((v) => v.replace(/\s/g, "") === condition) ?? -1;
            put(scope, col, block.find((r) => r[0] === "Completion Time (s)") ?? [], block.find((r) => r[0] === "Tokens (M)") ?? []);
          }
          const interval = ci.rows.find((r) => r[0].replace(/\s/g, "") === condition);
          const range = interval?.[2]?.match(/^(\d+\.\d+)\s*-\s*(\d+\.\d+)$/);
          const center = condition === "C0" ? score : c1p1;
          if (!range || !interval || center === undefined || Number(interval[1]) !== center ||
              !(Number(range[1]) <= center && center <= Number(range[2]))) throw new Error("CentaurEval Table 3 mismatch");
          if (condition === "C0") bounds = { low: Number(range[1]), high: Number(range[2]) };
          else {
            metrics.c1PassAt1Low = Number(range[1]);
            metrics.c1PassAt1High = Number(range[2]);
          }
        }
      }
      rows.push({
        model: guardSnapshot(mc.name),
        ...bounds,
        harness: "Copilot",
        score: round(score, 2),
        metrics,
      });
    }

    if (rows.length < 5) throw new Error(`centaureval: expected >=5 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
