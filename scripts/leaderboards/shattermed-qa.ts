import type { Leaderboard, LeaderboardRow } from "./types.ts";
import { fetchArxivHtml, parseLtxTables, firstNum, guardSnapshot, isRefRow, round } from "../lib/boards/np-ax6-tables.ts";

const ARXIV = "2603.12458";

export default {
  benchmark: "shattermed-qa",
  static: "paper",
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from ShatterMed-QA (arXiv:${ARXIV}) HTML Tables 3 and 4.`,
  headline: "ShatterMed-QA unweighted mean closed-book accuracy (%) across English Easy, English Hard, Chinese Easy, and Chinese Hard subsets from Table 3.",
  parts: {
    enEasy: "English Easy",
    enHard: "English Hard",
    zhEasy: "Chinese Easy",
    zhHard: "Chinese Hard",
  },
  stats: {
    zeroShotErrors: { name: "Zero-shot errors", unit: "count", better: "lower" },
    hardNegativeRate: { name: "Hard negative error rate", unit: "%", better: "lower" },
    recoveryRate: { name: "Reasoning recovery rate", unit: "%", better: "higher" },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const tables = parseLtxTables(html);
    const behavior = tables.find((x) => /^Table 4\b/i.test(x.caption) && /Aggregated Behavioral Metrics/i.test(x.caption));
    if (!behavior || behavior.rows[0]?.[1] !== 'Total Zero-Shot Errors' || !behavior.rows[0]?.[2]?.startsWith('HNE Rate')) {
      throw new Error('shattermed-qa: Table 4 changed');
    }
    const byLabel = new Map<string, Record<string, number>>();
    for (const [name, count, hne, recovery] of behavior.rows.slice(1)) {
      if (!count || !/^\d+$/.test(count)) continue;
      const key = name.toLowerCase();
      if (byLabel.has(key) || ![hne, recovery].every((v) => /^\d+(\.\d+)?%$/.test(v))) {
        throw new Error('shattermed-qa: Invalid behavioral metrics for ' + name);
      }
      byLabel.set(key, {
        zeroShotErrors: Number(count),
        hardNegativeRate: Number(hne.slice(0, -1)),
        recoveryRate: Number(recovery.slice(0, -1)),
      });
    }
    const t = tables.find((x) => /Table 3\b/i.test(x.caption) && /ShatterMed-QA/i.test(x.caption));
    if (!t) throw new Error("shattermed-qa: Table 3 not found");
    const rows: LeaderboardRow[] = [];
    let open: boolean | undefined;
    for (const r of t.rows.slice(2)) {
      const raw = (r[0] ?? "").trim();
      if (/^Open-Weights \(General Foundation\)$/i.test(raw)) {
        open = true;
        continue;
      }
      if (/^(?:Domain-Specific \(Medical\)|Proprietary Frontier Models)$/i.test(raw)) {
        open = undefined;
        continue;
      }
      if (!raw || isRefRow(raw) || /Models$|Foundation\)|Medical\)/i.test(raw)) continue;
      const ee = firstNum(r[2]), eh = firstNum(r[3]), ze = firstNum(r[4]), zh = firstNum(r[5]);
      if (ee === undefined || eh === undefined || ze === undefined || zh === undefined) continue;
      const size = r[1]?.match(/^(\d+(?:\.\d+)?)B$/);
      // Table 4 spells the two Grok-4.1 configurations with a hyphen in the version.
      const key = raw.toLowerCase().replace(/^grok-4\.1-fast-/, 'grok-4-1-fast-');
      const extra = byLabel.get(key);
      if (!extra) throw new Error('shattermed-qa: Missing Table 4 row ' + raw);
      byLabel.delete(key);
      let model = raw;
      let setting: string | undefined;
      if (/^Grok-4\.1-fast-reasoning$/i.test(raw)) { model = "Grok 4.1 Fast"; setting = "reasoning"; }
      else if (/^Grok-4\.1-fast-non-reasoning$/i.test(raw)) { model = "Grok 4.1 Fast"; setting = "non-reasoning"; }
      else if (/^Grok-4-fast-reasoning$/i.test(raw)) { model = "Grok 4 Fast"; setting = "reasoning"; }
      else if (/^Grok-4-fast-non-reasoning$/i.test(raw)) { model = "Grok 4 Fast"; setting = "non-reasoning"; }
      rows.push({
        model: guardSnapshot(model), ...(open !== undefined ? { open } : {}),
        ...(size ? { params: Number(size[1]) } : {}),
        score: round((ee + eh + ze + zh) / 4, 2),
        ...(setting ? { setting } : {}),
        metrics: { ...extra, enEasy: round(ee, 2), enHard: round(eh, 2), zhEasy: round(ze, 2), zhHard: round(zh, 2) },
      });
    }
    if (byLabel.size) throw new Error('shattermed-qa: Unmatched Table 4 models');
    if (rows.length < 18) throw new Error(`shattermed-qa: expected >=18 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
