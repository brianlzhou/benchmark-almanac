import type { Leaderboard, LeaderboardRow } from "./types.ts";
import { fetchArxivHtml, parseLtxTables, firstNum, guardSnapshot, isRefRow, round } from "../lib/boards/np-ax6-tables.ts";

const ARXIV = "2603.06636";

const UNDERSPEC = new Set(["gemini-3", "gemini-2.5", "claude-4.5", "claude-4"]);

export default {
  benchmark: "smartbench",
  static: "paper",
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from SmartBench (arXiv:${ARXIV}) HTML Tables 2 and 4.`,
  headline: "SmartBench unweighted mean smart-home anomaly detection F1 (%) across the Context-Independent and Context-Dependent tracks from Table 2.",
  stats: {
    compressionRawTokensM: { name: "Raw tokens in the compression study", unit: "millions", note: "Table 4 covers a subset of 50 context-dependent samples." },
    compressionCcTokensM: { name: "Compressed tokens in the compression study", unit: "millions", note: "Table 4 covers the same 50 samples with context compression." },
    compressionRawAccuracy: { name: "Raw accuracy on the compression subset", unit: "%", better: "higher" },
    compressionCcAccuracy: { name: "Compressed accuracy on the compression subset", unit: "%", better: "higher" },
    compressionRawF1: { name: "Raw F1 on the compression subset", unit: "%", better: "higher" },
    compressionCcF1: { name: "Compressed F1 on the compression subset", unit: "%", better: "higher" },
  },
  parts: {
    ctxIndep: "Context-Independent F1",
    ctxDep: "Context-Dependent F1",
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const tables = parseLtxTables(html);
    const t = tables.find((x) => /Table 2\b/i.test(x.caption) && /SmartBench/i.test(x.caption));
    if (!t) throw new Error("smartbench: Table 2 not found");
    const study = tables.find((x) => x.caption.startsWith("Table 4. The performance of LLMs on compressed samples"));
    if (!study || study.rows[0][5] !== "Token" || study.rows[1].slice(1).join("/") !== "Raw/CC/Raw/CC/Raw/CC")
      throw new Error("smartbench: missing compression comparison");
    const compression = new Map<string, Record<string, number>>();
    for (const [label, ...cells] of study.rows.slice(2)) {
      if (compression.has(label)) throw new Error("smartbench: duplicate study label " + label);
      const keys = ["RawAccuracy", "CcAccuracy", "RawF1", "CcF1", "RawTokensM", "CcTokensM"];
      const extra: Record<string, number> = {};
      keys.forEach((suffix, i) => {
        const m = cells[i]?.match(/^(\d+(?:\.\d+)?)(%|M)$/);
        if (!m || m[2] !== (i < 4 ? "%" : "M")) throw new Error("smartbench: invalid compression units");
        extra["compression" + suffix] = Number(m[1]);
      });
      compression.set(label, extra);
    }
    const rows: LeaderboardRow[] = [];
    for (const r of t.rows.slice(2)) {
      const raw = (r[0] ?? "").trim();
      if (!raw || isRefRow(raw)) continue;
      const f1a = firstNum(r[3]), f1b = firstNum(r[8]);
      if (f1a === undefined || f1b === undefined) continue;
      const model = UNDERSPEC.has(raw.toLowerCase()) ? `${raw} (variant unspecified)` : guardSnapshot(raw);
      rows.push({
        model,
        score: round((f1a + f1b) / 2, 2),
        metrics: { ...compression.get(raw), ctxIndep: round(f1a, 1), ctxDep: round(f1b, 1) },
      });
    }
    if (rows.length < 8) throw new Error(`smartbench: expected >=8 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
