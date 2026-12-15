import type { Leaderboard, LeaderboardRow } from "./types.ts";
import { fetchArxivHtml, parseLtxTables, firstNum, guardSnapshot, isRefRow, round } from "../lib/boards/np-ax6-tables.ts";

const ARXIV = "2602.11348";

export default {
  benchmark: "agentnoisebench",
  static: "paper",
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from AgentNoiseBench (arXiv:${ARXIV}) HTML Table 1.`,
  headline: "AgentNoiseBench unweighted mean noisy-environment success rate (%) across tau2-bench, Vitabench, and Search Tool_Noise and User_Noise tracks from Table 1 (reported proportions scaled to percent), with clean Origin averages in stats.",
  parts: {
    tau2Tool: "tau2-bench Tool Noise",
    tau2User: "tau2-bench User Noise",
    vitaTool: "Vitabench Tool Noise",
    vitaUser: "Vitabench User Noise",
    searchTool: "Search Tool Noise",
  },
  stats: {
    cleanMean: { name: "Clean Origin Mean", unit: "%", better: "higher" },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const t = parseLtxTables(html).find((x) => /Table 1\b/i.test(x.caption) && /Model performance across different domains/i.test(x.caption));
    if (!t) throw new Error("agentnoisebench: Table 1 not found");
    const toPct = (v: number) => round(v <= 1 ? v * 100 : v, 1);
    const rows: LeaderboardRow[] = [];
    let inThinking = false;
    for (const r of t.rows.slice(2)) {
      const raw = (r[0] ?? "").trim();
      if (!raw) continue;
      if (/^Non-thinking Models$/i.test(raw)) { inThinking = false; continue; }
      if (/^Thinking Models$/i.test(raw)) { inThinking = true; continue; }
      if (isRefRow(raw)) continue;
      const t2t = firstNum(r[2]), t2u = firstNum(r[3]), vt = firstNum(r[5]), vu = firstNum(r[6]), st = firstNum(r[8]);
      if (t2t === undefined || t2u === undefined || vt === undefined || vu === undefined || st === undefined) continue;
      let model = raw;
      let setting: string | undefined;
      if (/\((?:w\/\s*thinking|think\s+on)\)/i.test(raw)) {
        model = raw.replace(/\s*\((?:w\/\s*thinking|think\s+on)\)/i, "").trim();
        setting = "thinking";
      } else if (/\((?:w\/o\s*thinking|think\s+off)\)/i.test(raw)) {
        model = raw.replace(/\s*\((?:w\/o\s*thinking|think\s+off)\)/i, "").trim();
        setting = "non-thinking";
      } else if (inThinking && /^Gemini-2\.5-Pro$/i.test(raw)) {
        setting = "thinking";
      }
      const metrics: Record<string, number> = {
        tau2Tool: toPct(t2t),
        tau2User: toPct(t2u),
        vitaTool: toPct(vt),
        vitaUser: toPct(vu),
        searchTool: toPct(st),
      };
      const o1 = firstNum(r[1]), o2 = firstNum(r[4]), o3 = firstNum(r[7]);
      if (o1 !== undefined && o2 !== undefined && o3 !== undefined) {
        metrics.cleanMean = round((toPct(o1) + toPct(o2) + toPct(o3)) / 3, 2);
      }
      rows.push({
        model: guardSnapshot(model),
        score: round((toPct(t2t) + toPct(t2u) + toPct(vt) + toPct(vu) + toPct(st)) / 5, 2),
        ...(setting ? { setting } : {}),
        metrics,
      });
    }
    if (rows.length < 20) throw new Error(`agentnoisebench: expected >=20 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
