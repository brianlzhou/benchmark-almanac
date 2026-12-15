import type { Leaderboard, LeaderboardRow } from "./types.ts";
import { fetchArxivHtml, parseLtxTables, firstNum, guardSnapshot, isRefRow, round } from "../lib/boards/np-ax6-tables.ts";

const ARXIV = "2603.15030";

export default {
  benchmark: "vtc-bench",
  static: "paper",
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from VTC-Bench (arXiv:${ARXIV}) HTML Table 4.`,
  headline: "VTC-Bench overall visual tool-calling accuracy (%) across nine visual reasoning tasks under Base, Code, and Interleaved settings from Table 4.",
  stats: { activeParams: { name: "Active parameters", unit: "billions" } },
  parts: {
    ocr: "OCR",
    attn: "Attention",
    rest: "Restoration",
    chart: "Chart",
    meas: "Measurement",
    count: "Counting",
    math: "Math",
    spat: "Spatial",
    color: "Color",
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const t = parseLtxTables(html).find((x) => /Table 4\b/i.test(x.caption) && /Comprehensive evaluation/i.test(x.caption));
    if (!t) throw new Error("vtc-bench: Table 4 not found");
    const rows: LeaderboardRow[] = [];
    let curModel = "";
    let curSize = "";
    let open: boolean | undefined;
    for (const r of t.rows.slice(1)) {
      const m0 = (r[0] ?? "").trim();
      const s0 = (r[1] ?? "").trim();
      if (/^Category\s+\d/i.test(m0)) {
        open = /^Category [34]: Open-source /i.test(m0) ? true :
          /^Category [12]: Proprietary /i.test(m0) ? false : undefined;
        continue;
      }
      if (m0) { curModel = m0; curSize = s0; }
      const rawSet = (r[2] ?? "").trim();
      const ov = firstNum(r[3]);
      if (!curModel || isRefRow(curModel) || ov === undefined) continue;
      let model = curModel;
      if (/^GPT-o3$/i.test(model)) model = "o3";
      else if (/^GPT-o4-mini$/i.test(model)) model = "o4-mini";
      else if (/^Gemini-3\.0-Flash$/i.test(model)) model = "Gemini 3 Flash";
      else if (/^Gemini-3\.0-Pro$/i.test(model)) model = "Gemini 3 Pro";
      else if (/^Qwen3-VL-(Instruct|Thinking)$/i.test(model) && curSize && curSize !== "-") {
        const mode = model.split("-").pop();
        model = `Qwen3-VL-${curSize}-${mode}`;
      } else if (/^Qwen2\.5-VL$/i.test(model) && curSize && curSize !== "-") {
        model = `Qwen2.5-VL-${curSize}`;
      } else if (curSize && curSize !== "-" && !model.includes(curSize)) {
        model = `${model}-${curSize}`;
      }
      const setting = /^Inter\.?$/i.test(rawSet) ? "interleaved" : (rawSet ? rawSet.toLowerCase() : undefined);
      const metrics: Record<string, number> = {};
      const keys = ["ocr", "attn", "rest", "chart", "meas", "count", "math", "spat", "color"];
      keys.forEach((k, i) => { const v = firstNum(r[i + 5]); if (v !== undefined) metrics[k] = round(v, 2); });
      const size = curSize.match(/^(\d+)B(?:-A(\d+)B)?$/);
      if (size?.[2]) metrics.activeParams = Number(size[2]);
      rows.push({
        model: guardSnapshot(model), score: round(ov, 2), ...(setting ? { setting } : {}), metrics,
        ...(open !== undefined ? { open } : {}),
        ...(size ? { params: Number(size[1]) } : {}),
      });
    }
    if (rows.length < 30) throw new Error(`vtc-bench: expected >=30 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
