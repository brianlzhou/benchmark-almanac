import type { Leaderboard, LeaderboardRow } from "./types.ts";
import { fetchArxivHtml, parseLtxTables, firstNum, guardSnapshot, isRefRow, round } from "../lib/boards/np-ax7-tables.ts";

const ARXIV = "2511.01678";

export default {
  benchmark: "lumosbench",
  static: "paper",
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from LumosBench (arXiv:${ARXIV}, arXiv.org perpetual non-exclusive license) HTML Table 7.`,
  headline: "LumosBench six-dimensional attribute-level relighting controllability average score (0 to 1) from Table 7.",
  parts: {
    direction: "Direction",
    lightSourceType: "Light Source Type",
    intensity: "Intensity",
    colorTemperature: "Color Temperature",
    temporalDynamics: "Temporal Dynamics",
    opticalPhenomena: "Optical Phenomena",
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const t = parseLtxTables(html).find((x) => /Table 7\b/i.test(x.caption) && /attribute-level controllability/i.test(x.caption));
    if (!t) throw new Error("lumosbench: Table 7 not found");

    const rows: LeaderboardRow[] = [];
    for (const r of t.rows.slice(1)) {
      const raw = (r[0] ?? "").trim();
      const paramsCell = (r[1] ?? "").trim();
      if (!raw || isRefRow(raw)) continue;
      if (/^(?:General Models|Specialized Models)$/i.test(raw)) continue;
      if (/w\/o lumos captions/i.test(raw)) continue;
      const avg = firstNum(r[8]);
      if (avg === undefined) continue;

      let model = raw;
      let models: string[] | undefined;
      if (/^Wan2\.1$/i.test(raw)) {
        // Section 5.1 explicitly specifies Wan2.1-T2V-1.3B-480P; keep 14B distinct as Wan2.1-14B
        model = /1\.3B/i.test(paramsCell) ? "Wan2.1-T2V-1.3B" : `Wan2.1-${paramsCell}`;
      } else if (/^Light-A-Video\s*\+\s*(.+)$/i.test(raw)) {
        const m2 = raw.match(/^Light-A-Video\s*\+\s*(.+)$/i)!;
        models = ["Light-A-Video", m2[1].trim()];
      }

      const metrics: Record<string, number> = {};
      const d = firstNum(r[2]); if (d !== undefined) metrics.direction = round(d, 3);
      const l = firstNum(r[3]); if (l !== undefined) metrics.lightSourceType = round(l, 3);
      const i = firstNum(r[4]); if (i !== undefined) metrics.intensity = round(i, 3);
      const c = firstNum(r[5]); if (c !== undefined) metrics.colorTemperature = round(c, 3);
      const td = firstNum(r[6]); if (td !== undefined) metrics.temporalDynamics = round(td, 3);
      const op = firstNum(r[7]); if (op !== undefined) metrics.opticalPhenomena = round(op, 3);

      const pVal = firstNum(paramsCell);
      rows.push({
        model: guardSnapshot(model),
        ...(models ? { models } : {}),
        ...(pVal !== undefined && pVal > 0 ? { params: round(pVal, 2) } : {}),
        score: round(avg, 3),
        metrics,
      });
    }

    if (rows.length < 9) throw new Error(`lumosbench: expected >=9 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
