import type { Leaderboard, LeaderboardRow } from "./types.ts";
import { fetchArxivHtml, parseLtxTables, firstNum, guardSnapshot, isRefRow, round } from "../lib/boards/np-ax7-tables.ts";

const ARXIV = "2511.01166";

// Exact checkpoints from Section 4.1 of arXiv:2511.01166
function normalizeModel(raw: string): string {
  const s = raw.trim();
  if (/^DeepSeek-V3\.2$/i.test(s)) return "DeepSeek-V3.2-Exp";
  if (/^Qwen3-235B$/i.test(s)) return "Qwen3-235B-A22B";
  if (/^Qwen3-Next$/i.test(s)) return "Qwen3-Next-80B-A3B (variant unspecified)";
  return guardSnapshot(s);
}

export default {
  benchmark: "microremed",
  static: "paper",
  harnesses: "system",
  reference: ["SoloGen"],
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from MicroRemed (arXiv:${ARXIV}, arXiv.org perpetual non-exclusive license) HTML Table 2.`,
  headline: "MicroRemed overall microservice remediation accuracy (%) across Train-Ticket, Online-Boutique, and Simple-Micro under SoloGen (single-pass reference) and ThinkRemed (multi-agent system) from Table 2.",
  parts: {
    ttEasy: { name: "Easy", group: "Train-Ticket" },
    ttMedium: { name: "Medium", group: "Train-Ticket" },
    ttHard: { name: "Hard", group: "Train-Ticket" },
    obEasy: { name: "Easy", group: "Online-Boutique" },
    obMedium: { name: "Medium", group: "Online-Boutique" },
    obHard: { name: "Hard", group: "Online-Boutique" },
    smEasy: { name: "Easy", group: "Simple-Micro" },
    smMedium: { name: "Medium", group: "Simple-Micro" },
    smHard: { name: "Hard", group: "Simple-Micro" },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const t = parseLtxTables(html).find((x) => /Table 2\b/i.test(x.caption) && /Remediation accuracy/i.test(x.caption));
    if (!t) throw new Error("microremed: Table 2 not found");

    const rows: LeaderboardRow[] = [];
    const partKeys = ["ttEasy", "ttMedium", "ttHard", "obEasy", "obMedium", "obHard", "smEasy", "smMedium", "smHard"] as const;
    for (const r of t.rows.slice(2)) {
      const raw = (r[0] ?? "").trim();
      const method = (r[1] ?? "").trim();
      if (!raw || !method || isRefRow(raw)) continue;
      if (/^(?:Closed-Sourced|Open-Sourced)/i.test(raw)) continue;
      const overall = firstNum(r[11]);
      if (overall === undefined) continue;
      const metrics: Record<string, number> = {};
      partKeys.forEach((k, i) => {
        const v = firstNum(r[2 + i]);
        if (v !== undefined) metrics[k] = round(v, 2);
      });
      rows.push({
        model: normalizeModel(raw),
        harness: method,
        score: round(overall, 2),
        metrics,
      });
    }

    if (rows.length < 18) throw new Error(`microremed: expected >=18 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
