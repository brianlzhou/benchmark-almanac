import type { Leaderboard, LeaderboardRow } from "./types.ts";
import { fetchArxivHtml, parseLtxTables, guardSnapshot, isRefRow, round } from "../lib/boards/np-ax7-tables.ts";

const ARXIV = "2511.00421";

// Parse numbers including leading-decimal notation like ".758"
function parseDec(raw: string | undefined): number | undefined {
  if (!raw) return undefined;
  const cleaned = raw.replace(/,/g, "").trim();
  const m = cleaned.match(/-?(?:\d+(?:\.\d+)?|\.\d+)/);
  return m ? Number(m[0]) : undefined;
}

function parseModelAndSetting(raw: string): { model: string; setting?: string } {
  const s = raw.trim();
  // Separate fine-tuned LoRA variant so it never collides with base Qwen3-32B
  if (/^Qwen3-32B\s*\+\s*LoRA\s*\(think\)$/i.test(s)) {
    return { model: "Qwen3-32B + LoRA (MedRECT SFT)", setting: "thinking" };
  }
  if (/^Qwen3-32B\s*\(think\)$/i.test(s)) return { model: "Qwen3-32B", setting: "thinking" };
  if (/^Qwen3-32B\s*\(no-think\)$/i.test(s)) return { model: "Qwen3-32B", setting: "non-thinking" };
  const oss = s.match(/^(gpt-oss-(?:120b|20b))\s*\((high|medium|low)\)$/i);
  if (oss) return { model: oss[1], setting: oss[2].toLowerCase() };
  // Section 4.1 explicitly specifies API default medium effort for GPT-5 and o3, and extended thinking for Claude Sonnet 4
  if (/^(?:GPT-5|o3)$/i.test(s)) return { model: s, setting: "medium" };
  if (/^Claude Sonnet 4$/i.test(s)) return { model: s, setting: "thinking" };
  return { model: guardSnapshot(s) };
}

export default {
  benchmark: "medrect",
  static: "paper",
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from MedRECT (arXiv:${ARXIV}, arXiv.org perpetual non-exclusive license) HTML Table 2.`,
  headline: "MedRECT unweighted bilingual average Error Sentence Extraction accuracy (%) across MedRECT-ja and MedRECT-en from Table 2, with per-language extraction accuracies in parts and Error Detection F1 and Reference-based Correction Similarity averages in stats.",
  parts: {
    ja: "MedRECT-ja",
    en: "MedRECT-en",
  },
  stats: {
    errorDetectionF1Ja: { name: "Error Detection F1 (Japanese)", unit: "score", better: "higher" },
    errorDetectionF1En: { name: "Error Detection F1 (English)", unit: "score", better: "higher" },
    correctionSimJa: { name: "Correction Similarity Avg (Japanese)", unit: "score", better: "higher" },
    correctionSimEn: { name: "Correction Similarity Avg (English)", unit: "score", better: "higher" },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const t = parseLtxTables(html).find((x) => /Table 2\b/i.test(x.caption) && /Bilingual performance/i.test(x.caption));
    if (!t) throw new Error("medrect: Table 2 not found");

    const rows: LeaderboardRow[] = [];
    for (const r of t.rows.slice(3)) {
      const raw = (r[0] ?? "").trim();
      if (!raw || isRefRow(raw)) continue;
      if (/^(?:Reasoning models|Non-reasoning models|Medical-domain models)$/i.test(raw)) continue;
      const jaAcc = parseDec(r[2]);
      const enAcc = parseDec(r[8]);
      if (jaAcc === undefined || enAcc === undefined) continue;
      const { model, setting } = parseModelAndSetting(raw);
      const metrics: Record<string, number> = {
        ja: round(jaAcc, 1),
        en: round(enAcc, 1),
      };
      const f1Ja = parseDec(r[1]); if (f1Ja !== undefined) metrics.errorDetectionF1Ja = round(f1Ja, 3);
      const simJa = parseDec(r[6]); if (simJa !== undefined) metrics.correctionSimJa = round(simJa, 3);
      const f1En = parseDec(r[7]); if (f1En !== undefined) metrics.errorDetectionF1En = round(f1En, 3);
      const simEn = parseDec(r[12]); if (simEn !== undefined) metrics.correctionSimEn = round(simEn, 3);
      rows.push({
        model,
        ...(setting ? { setting } : {}),
        score: round((jaAcc + enAcc) / 2, 2),
        metrics,
      });
    }

    if (rows.length < 17) throw new Error(`medrect: expected >=17 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
