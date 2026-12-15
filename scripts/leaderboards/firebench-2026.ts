import type { Leaderboard, LeaderboardRow } from "./types.ts";
import { fetchArxivHtml, parseLtxTables, firstNum, guardSnapshot, isRefRow, round } from "../lib/boards/np-ax6-tables.ts";

const ARXIV = "2603.04857";

export default {
  benchmark: "firebench-2026",
  static: "paper",
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from FireBench (arXiv:${ARXIV}) HTML Table 2.`,
  headline: "FireBench overall instruction-following compliance rate (%) across six requirement categories from Table 2.",
  parts: {
    format: "Format",
    ordered: "Ordered Responses",
    ranking: "Ranking",
    overconfidence: "Overconfidence",
    posContent: "Positive Content",
    negContent: "Negative Content",
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const t = parseLtxTables(html).find((x) => /Table 2\b/i.test(x.caption) && /FireBench/i.test(x.caption));
    if (!t) throw new Error("firebench-2026: Table 2 not found");
    const rows: LeaderboardRow[] = [];
    for (const r of t.rows.slice(1)) {
      const raw = (r[0] ?? "").trim();
      if (!raw || isRefRow(raw)) continue;
      const ov = firstNum(r[7]);
      if (ov === undefined) continue;
      let model = raw;
      let setting: string | undefined;
      if (/^GPT-5\.1\s+Medium\s+Thinking$/i.test(raw)) { model = "GPT-5.1"; setting = "medium thinking"; }
      else if (/^Qwen3\s+235B\s+Thinking\s+2507$/i.test(raw)) model = "Qwen3-235B-A22B-Thinking-2507";
      else if (/^Qwen3\s+235B\s+Instruct\s+2507$/i.test(raw)) model = "Qwen3-235B-A22B-Instruct-2507";
      else if (/^Kimi\s+K2\s+Instruct\s+0905$/i.test(raw)) model = "Kimi-K2-Instruct-0905";
      const metrics: Record<string, number> = {};
      const keys = ["format", "ordered", "ranking", "overconfidence", "posContent", "negContent"];
      keys.forEach((k, i) => { const v = firstNum(r[i + 1]); if (v !== undefined) metrics[k] = round(v, 1); });
      rows.push({ model: guardSnapshot(model), score: round(ov, 1), ...(setting ? { setting } : {}), metrics });
    }
    if (rows.length < 10) throw new Error(`firebench-2026: expected >=10 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
