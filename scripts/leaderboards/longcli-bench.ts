import type { Leaderboard, LeaderboardRow } from "./types.ts";
import { fetchArxivHtml, parseLtxTables, firstNum, guardSnapshot, isRefRow, round } from "../lib/boards/np-ax6-tables.ts";

const ARXIV = "2602.14337";

export default {
  benchmark: "longcli-bench",
  static: "paper",
  harnesses: "system",
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from LongCLI-Bench (arXiv:${ARXIV}) HTML Table 2.`,
  headline: "LongCLI-Bench average full-task pass rate (%) over three attempts across Codex, Claude Code, and OpenHands agent harnesses from Table 2, with pass@3, F2P pass, P2P pass, and runtime in stats.",
  stats: {
    passAt3: { name: "Pass@3", unit: "%", better: "higher" },
    f2pPass: { name: "F2P Pass", unit: "%", better: "higher" },
    p2pPass: { name: "P2P Pass", unit: "%", better: "higher" },
    timeMin: { name: "Avg Time", unit: "minutes", better: "lower" },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const t = parseLtxTables(html).find((x) => /Table 2\b/i.test(x.caption) && /LongCLI-Bench/i.test(x.caption));
    if (!t) throw new Error("longcli-bench: Table 2 not found");
    const rows: LeaderboardRow[] = [];
    let curHarness = "";
    for (const r of t.rows.slice(1)) {
      const h = (r[0] ?? "").trim();
      if (h) curHarness = h;
      const model = (r[1] ?? "").trim();
      if (!model || isRefRow(model)) continue;
      const pass = firstNum(r[2]);
      if (pass === undefined) continue;
      const metrics: Record<string, number> = {};
      const p3 = firstNum(r[3]); if (p3 !== undefined) metrics.passAt3 = round(p3, 1);
      const f2p = firstNum(r[4]); if (f2p !== undefined) metrics.f2pPass = round(f2p, 1);
      const p2p = firstNum(r[6]); if (p2p !== undefined) metrics.p2pPass = round(p2p, 1);
      const tm = firstNum(r[8]); if (tm !== undefined) metrics.timeMin = round(tm, 1);
      rows.push({
        model: guardSnapshot(model),
        ...(curHarness ? { harness: curHarness } : {}),
        score: round(pass, 1),
        metrics,
      });
    }
    if (rows.length < 9) throw new Error(`longcli-bench: expected >=9 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
