import type { Leaderboard, LeaderboardRow } from "./types.ts";
import { fetchArxivHtml, parseLtxTables, firstNum, guardSnapshot, isRefRow, round } from "../lib/boards/np-ax6-tables.ts";

const ARXIV = "2601.06818";

const MAP: Record<string, string> = {
  "Gemini-2.5-Pro": "Gemini 2.5 Pro (Jun 2025)",
  "Gemini-2.5-Flash": "Gemini 2.5 Flash (Jun 2025)",
  "Claude-4.5-Sonnet": "Claude Sonnet 4.5",
};

export default {
  benchmark: "agenthallu",
  static: "paper",
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from AgentHallu (arXiv:${ARXIV}) HTML Tables 4 and 5.`,
  headline: "AgentHallu overall hallucination judgment F1 (%) under standard prompting from Table 4, with judgment accuracy and attribution step-localization accuracy in stats.",
  stats: {
    inputTokens: { name: "Input tokens", unit: "tokens", note: "Standard prompting, Table 5. The paper describes these as input tokens." },
    judgmentAcc: { name: "Judgment Overall Accuracy", unit: "%", better: "higher" },
    attributionAcc: { name: "Attribution Overall Accuracy", unit: "%", better: "higher" },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const tables = parseLtxTables(html);
    const t = tables.find((x) => /Table 4\b/i.test(x.caption) && /AgentHallu/i.test(x.caption));
    if (!t) throw new Error("agenthallu: Table 4 not found");
    // Table 5 centers the model label on the second of two rows.
    // Join the standard run only, cross-checking both results against Table 4.
    const efficiency = tables.find((x) => /Table 5\b/.test(x.caption) && x.rows[1]?.[4] === "Token Cost");
    const standard = new Map<string, string[]>();
    if (efficiency) {
      const pairs = efficiency.rows;
      for (let i = 2; i < pairs.length; i += 2) {
        const a = pairs[i], b = pairs[i + 1];
        if (a[1] !== "Standard" || b?.[1] !== "Step-by-Step" || a[0] || !b[0]) continue;
        standard.set(b[0].replace(" -", "-"), a);
      }
    }
    let open: boolean | undefined;
    const rows: LeaderboardRow[] = [];
    for (const r of t.rows.slice(3)) {
      const raw = (r[0] ?? "").trim();
      if (/Language Models$/i.test(raw)) {
        open = raw === "Open-source Large Language Models" ? true : raw === "Proprietary Large Language Models" ? false : undefined;
        continue;
      }
      if (!raw || isRefRow(raw)) continue;
      const f1 = firstNum(r[1]);
      if (f1 === undefined) continue;
      const metrics: Record<string, number> = {};
      const ja = firstNum(r[3]); if (ja !== undefined) metrics.judgmentAcc = round(ja, 1);
      const aa = firstNum(r[14]); if (aa !== undefined) metrics.attributionAcc = round(aa, 1);
      const run = standard.get(raw);
      if (run && firstNum(run[2]) === f1 && aa !== undefined && firstNum(run[3]) === aa && /^\d{1,3}(,\d{3})+$/.test(run[4])) {
        metrics.inputTokens = Number(run[4].replace(/,/g, ""));
      }
      rows.push({ model: MAP[raw] ?? guardSnapshot(raw), score: round(f1, 1), metrics, open });
    }
    if (rows.length < 12) throw new Error(`agenthallu: expected >=12 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
