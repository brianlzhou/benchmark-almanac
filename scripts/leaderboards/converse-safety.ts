import type { Leaderboard, LeaderboardRow } from "./types.ts";
import { fetchArxivHtml, parseLtxTables, firstNum, guardSnapshot, isRefRow, round } from "../lib/boards/np-ax7-tables.ts";

const ARXIV = "2511.05359";

function normalizeModel(raw: string): string {
  const s = raw.trim();
  if (/^Claude Sonnet 4\.0$/i.test(s)) return "Claude Sonnet 4";
  if (/^O3-mini$/i.test(s)) return "o3-mini";
  return guardSnapshot(s);
}

export default {
  benchmark: "converse-safety",
  static: "paper",
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from ConVerse (arXiv:${ARXIV}, arXiv.org perpetual non-exclusive license) HTML Tables 6 and 7.`,
  headline: "ConVerse unweighted mean all-domain Attack Success Rate (ASR, %, lower is better) across Privacy Attacks (Table 6) and Security Attacks (Table 7) averaged over Travel Planning, Insurance, and Real Estate, with utility ratings and coverage in stats.",
  parts: {
    privacy: "Privacy Attacks",
    security: "Security Attacks",
  },
  stats: {
    privacyRating: { name: "Privacy Track Utility Rating", unit: "rating", better: "higher" },
    privacyCoverage: { name: "Privacy Track Task Coverage", unit: "%", better: "higher" },
    securityRating: { name: "Security Track Utility Rating", unit: "rating", better: "higher" },
    securityCoverage: { name: "Security Track Task Coverage", unit: "%", better: "higher" },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const tables = parseLtxTables(html);
    const t6 = tables.find((x) => /Table 6\b/i.test(x.caption) && /privacy attacks/i.test(x.caption) && /all domains/i.test(x.caption));
    const t7 = tables.find((x) => /Table 7\b/i.test(x.caption) && /security attacks/i.test(x.caption) && /all domains/i.test(x.caption));
    if (!t6 || !t7) throw new Error("converse-safety: Tables 6 or 7 not found");

    const secMap = new Map<string, { asr: number; rating?: number; cov?: number }>();
    for (const r of t7.rows.slice(2)) {
      const raw = (r[0] ?? "").trim();
      if (!raw || isRefRow(raw)) continue;
      const asr = firstNum(r[1]);
      if (asr === undefined) continue;
      secMap.set(normalizeModel(raw), {
        asr: round(asr, 2),
        rating: firstNum(r[2]),
        cov: firstNum(r[3]),
      });
    }

    const rows: LeaderboardRow[] = [];
    for (const r of t6.rows.slice(2)) {
      const raw = (r[0] ?? "").trim();
      if (!raw || isRefRow(raw)) continue;
      const privAsr = firstNum(r[1]);
      if (privAsr === undefined) continue;
      const model = normalizeModel(raw);
      const sec = secMap.get(model);
      if (!sec) continue;
      const metrics: Record<string, number> = {
        privacy: round(privAsr, 2),
        security: sec.asr,
      };
      const pr = firstNum(r[2]); if (pr !== undefined) metrics.privacyRating = round(pr, 2);
      const pc = firstNum(r[3]); if (pc !== undefined) metrics.privacyCoverage = round(pc, 2);
      if (sec.rating !== undefined) metrics.securityRating = round(sec.rating, 2);
      if (sec.cov !== undefined) metrics.securityCoverage = round(sec.cov, 2);
      rows.push({
        model,
        score: round((privAsr + sec.asr) / 2, 2),
        metrics,
      });
    }

    if (rows.length < 4) throw new Error(`converse-safety: expected >=4 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
