import type { Leaderboard, LeaderboardRow } from "./types.ts";
import { fetchArxivHtml, parseLtxTables, firstNum, guardSnapshot, isRefRow, round } from "../lib/boards/np-ax7-tables.ts";

const ARXIV = "2512.00818";

export default {
  benchmark: "med-cmr",
  static: "paper",
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from Med-CMR (arXiv:${ARXIV}, CC BY 4.0) HTML Tables 2 and 3.`,
  headline: "Med-CMR overall multiple-choice accuracy (%) from Table 2, with seven inference complexity types (Table 2) and six clinical intelligence domains (Table 3) in parts and open-ended scores in stats.",
  parts: {
    sod: { name: "Small-Object Detection (SOD)", group: "Inference Type" },
    fdd: { name: "Fine-Detail Discrimination (FDD)", group: "Inference Type" },
    su: { name: "Spatial Understanding (SU)", group: "Inference Type" },
    tp: { name: "Temporal Prediction (TP)", group: "Inference Type" },
    cr: { name: "Causal Reasoning (CR)", group: "Inference Type" },
    ltg: { name: "Long-Tail Generalization (LTG)", group: "Inference Type" },
    msi: { name: "Multi-Source Integration (MSI)", group: "Inference Type" },
    cds: { name: "Clinical Decision Support (CDS)", group: "Medical Intelligence" },
    dx: { name: "Diagnosis (DX)", group: "Medical Intelligence" },
    pa: { name: "Psychophysiologic Analysis (PA)", group: "Medical Intelligence" },
    pra: { name: "Procedural Risk Assessment (PRA)", group: "Medical Intelligence" },
    see: { name: "Staging & Extent Evaluation (SEE)", group: "Medical Intelligence" },
    tre: { name: "Treatment Response Evaluation (TRE)", group: "Medical Intelligence" },
  },
  stats: {
    openEndedScore: { name: "Open-Ended Overall Score", unit: "%", better: "higher" },
    consistency: { name: "Open-Ended Consistency", unit: "%", better: "higher" },
    coherence: { name: "Open-Ended Coherence", unit: "%", better: "higher" },
    visualAccuracy: { name: "Open-Ended Visual Accuracy", unit: "%", better: "higher" },
    groundTruthCorrectness: { name: "Open-Ended Ground-Truth Correctness", unit: "%", better: "higher" },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const tables = parseLtxTables(html);
    const t2 = tables.find((x) => /Table 2\b/i.test(x.caption) && /Seven inference types/i.test(x.caption));
    const t3 = tables.find((x) => /Table 3\b/i.test(x.caption) && /medical intelligence/i.test(x.caption));
    if (!t2) throw new Error("med-cmr: Table 2 not found");

    const t3Map = new Map<string, string[]>();
    if (t3) {
      for (const r of t3.rows.slice(1)) {
        const raw = (r[0] ?? "").trim();
        if (raw && !isRefRow(raw)) t3Map.set(raw, r);
      }
    }

    const rows: LeaderboardRow[] = [];
    const infKeys = ["sod", "fdd", "su", "tp", "cr", "ltg", "msi"] as const;
    const medKeys = ["cds", "dx", "pa", "pra", "see", "tre"] as const;
    for (const r of t2.rows.slice(1)) {
      const raw = (r[0] ?? "").trim();
      if (!raw || isRefRow(raw) || /^(?:Closed-source|Open-source)/i.test(raw)) continue;
      const mcqAll = firstNum(r[9]);
      if (mcqAll === undefined) continue;
      const metrics: Record<string, number> = {};
      infKeys.forEach((k, i) => {
        const v = firstNum(r[2 + i]);
        if (v !== undefined) metrics[k] = round(v, 2);
      });
      const r3 = t3Map.get(raw);
      if (r3) {
        medKeys.forEach((k, i) => {
          const v = firstNum(r3[1 + i]);
          if (v !== undefined) metrics[k] = round(v, 2);
        });
      }
      const con = firstNum(r[10]); if (con !== undefined) metrics.consistency = round(con, 2);
      const coh = firstNum(r[11]); if (coh !== undefined) metrics.coherence = round(coh, 2);
      const va = firstNum(r[12]); if (va !== undefined) metrics.visualAccuracy = round(va, 2);
      const gt = firstNum(r[13]); if (gt !== undefined) metrics.groundTruthCorrectness = round(gt, 2);
      const oe = firstNum(r[14]); if (oe !== undefined) metrics.openEndedScore = round(oe, 2);

      rows.push({
        model: guardSnapshot(raw),
        score: round(mcqAll, 2),
        metrics,
      });
    }

    if (rows.length < 18) throw new Error(`med-cmr: expected >=18 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
