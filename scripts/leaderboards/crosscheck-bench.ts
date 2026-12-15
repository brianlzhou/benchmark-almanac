import type { Leaderboard, LeaderboardRow } from "./types.ts";
import { fetchArxivHtml, parseLtxTables, firstNum, guardSnapshot, isRefRow, round } from "../lib/boards/np-ax7-tables.ts";

const ARXIV = "2511.21717";

function normalizeModel(raw: string): string {
  const s = raw.trim();
  if (/^Gemini-2\.5-pro-p-06-05$/i.test(s)) return "Gemini 2.5 Pro Preview 06-05";
  if (/^ByteDance-seed-1\.6$/i.test(s)) return "Doubao-Seed-1.6";
  if (/^Qwen2\.5VL-(\d+B)$/i.test(s)) return s.replace(/^Qwen2\.5VL-/i, "Qwen2.5-VL-");
  return guardSnapshot(s);
}

export default {
  benchmark: "crosscheck-bench",
  static: "paper",
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from CrossCheck-Bench (arXiv:${ARXIV}, arXiv.org perpetual non-exclusive license) HTML Table 1.`,
  headline: "CrossCheck-Bench overall average accuracy (%) across 15 multimodal contradiction subtasks spanning Perception, Integration, and Reasoning from Table 1.",
  parts: {
    ld: { name: "LogoDiff (LD)", group: "Perception" },
    br: { name: "BrandRecognition (BR)", group: "Perception" },
    pmp: { name: "ProductMainPart (PMP)", group: "Perception" },
    pmo: { name: "ProductMainPartOCR (PMO)", group: "Perception" },
    pd: { name: "ProductDiff (PD)", group: "Perception" },
    sp: { name: "StylePrice (SP)", group: "Perception" },
    brMulti: { name: "BrandRecognition Multi-Frame (BR*)", group: "Integration" },
    spu: { name: "SPU Match (SPU)", group: "Integration" },
    sku: { name: "SKU Match (SKU)", group: "Integration" },
    bdc: { name: "BrandCategory (BDC)", group: "Integration" },
    bc: { name: "Brand-Circumvention (BC)", group: "Reasoning" },
    bcMulti: { name: "Brand-Circumvention Multi-Frame (BC*)", group: "Reasoning" },
    bi: { name: "BrandIntent (BI)", group: "Reasoning" },
    pi: { name: "ProductIntent (PI)", group: "Reasoning" },
    biMulti: { name: "BrandIntent Multi-Frame (BI*)", group: "Reasoning" },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const t = parseLtxTables(html).find((x) => /Table 1\b/i.test(x.caption) && /Main results of the CrossCheck-Bench/i.test(x.caption));
    if (!t) throw new Error("crosscheck-bench: Table 1 not found");

    const partKeys = [
      "ld", "br", "pmp", "pmo", "pd", "sp",
      "brMulti", "spu", "sku", "bdc",
      "bc", "bcMulti", "bi", "pi", "biMulti",
    ] as const;

    const rows: LeaderboardRow[] = [];
    for (const r of t.rows.slice(2)) {
      const raw = (r[0] ?? "").trim();
      if (!raw || isRefRow(raw)) continue;
      if (/^(?:Open-Source|Closed-Source)/i.test(raw)) continue;
      const avg = firstNum(r[1]);
      if (avg === undefined) continue;
      const metrics: Record<string, number> = {};
      partKeys.forEach((k, i) => {
        const v = firstNum(r[2 + i]);
        if (v !== undefined) metrics[k] = round(v, 1);
      });
      rows.push({
        model: normalizeModel(raw),
        score: round(avg, 1),
        metrics,
      });
    }

    if (rows.length < 13) throw new Error(`crosscheck-bench: expected >=13 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
