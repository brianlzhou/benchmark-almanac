import type { Leaderboard, LeaderboardRow } from "./types.ts";
import { fetchArxivHtml, parseLtxTables, firstNum, guardSnapshot, isRefRow, round } from "../lib/boards/np-ax6-tables.ts";

const ARXIV = "2601.06636";

export default {
  benchmark: "medeinst",
  static: "paper",
  harnesses: "system",
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from MedEinst (arXiv:${ARXIV}) HTML Table 1.`,
  headline: "MedEinst clinical cognitive bias trap rate (%, lower is better) across LLMs and medical multi-agent harnesses from Table 1, with baseline and robust accuracy in stats.",
  stats: {
    baselineAcc: { name: "Baseline Accuracy", unit: "%", better: "higher" },
    robustAcc: { name: "Robust Accuracy", unit: "%", better: "higher" },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const t = parseLtxTables(html).find((x) => /Table 1\b/i.test(x.caption) && /Performance comparison of current LLMs/i.test(x.caption));
    if (!t) throw new Error("medeinst: Table 1 not found");
    let open: boolean | undefined;
    const rows: LeaderboardRow[] = [];
    for (const r of t.rows.slice(1)) {
      const raw = (r[0] ?? "").trim();
      if (/LLMs$|Agents$/i.test(raw)) {
        open = raw === "Open-Source LLMs" ? true : raw === "Proprietary LLMs" ? false : undefined;
        continue;
      }
      if (!raw || isRefRow(raw)) continue;
      const size = r[1]?.match(/^(\d+(?:\.\d+)?)B$/);
      const btr = firstNum(r[4]);
      if (btr === undefined) continue;
      let model = raw;
      let harness: string | undefined;
      const am = raw.match(/^(MDAgent|DyLAN|ECR-Agent)\s*\(([^)]+)\)$/i);
      if (am) {
        harness = am[1].trim();
        model = am[2].trim();
      } else if (/^MedGemma-27B-text-it$/i.test(raw)) {
        model = "MedGemma 27B";
      }
      const metrics: Record<string, number> = {};
      const ba = firstNum(r[2]); if (ba !== undefined) metrics.baselineAcc = round(ba, 2);
      const ra = firstNum(r[3]); if (ra !== undefined) metrics.robustAcc = round(ra, 2);
      rows.push({
        model: guardSnapshot(model),
        ...(harness ? { harness } : {}),
        score: round(btr, 2),
        ...(open !== undefined ? { open } : {}),
        ...(size ? { params: Number(size[1]) } : {}),
        metrics,
      });
    }
    if (rows.length < 15) throw new Error(`medeinst: expected >=15 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
