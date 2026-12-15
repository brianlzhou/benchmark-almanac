import type { Leaderboard, LeaderboardRow } from "./types.ts";
import { fetchArxivHtml, parseLtxTables, firstNum, guardSnapshot, isRefRow, round } from "../lib/boards/np-ax6-tables.ts";

const ARXIV = "2603.03194";

export default {
  benchmark: "beyondswe",
  static: "paper",
  harnesses: "system",
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from BeyondSWE (arXiv:${ARXIV}) HTML Tables 2 and 9.`,
  headline: "BeyondSWE average resolution and pass rate (%) across CrossRepo, DomainFix, DepMigrate, and Doc2Repo software engineering tracks from Tables 2 and 9.",
  parts: {
    crossRepo: "CrossRepo",
    domainFix: "DomainFix",
    depMigrate: "DepMigrate",
    doc2Repo: "Doc2Repo",
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const tables = parseLtxTables(html);
    const t2 = tables.find((x) => /Table 2\b/i.test(x.caption) && /BeyondSWE/i.test(x.caption));
    const t9 = tables.find((x) => /Table 9\b/i.test(x.caption) && /BeyondSWE/i.test(x.caption));
    if (!t2) throw new Error("beyondswe: Table 2 not found");

    const rows: LeaderboardRow[] = [];
    for (const t of [t2, ...(t9 ? [t9] : [])]) {
      let curHarness = "";
      for (const r of t.rows.slice(2)) {
        const raw = (r[0] ?? "").trim();
        if (!raw) continue;
        if (/^(?:Codex|OpenHands|SearchSWE)$/i.test(raw) && firstNum(r[6]) === undefined) {
          curHarness = raw;
          continue;
        }
        if (isRefRow(raw)) continue;
        const avg = firstNum(r[6]);
        if (avg === undefined) continue;
        let model = raw;
        let setting: string | undefined;
        const pm = model.match(/^(.+?)\s+w\/\s+(.+)$/i);
        if (pm) { model = pm[1].trim(); setting = pm[2].trim(); }
        const em = model.match(/^(.+?)\s*\((xhigh|high|medium|low|max)\)\s*$/i);
        if (em) {
          model = em[1].trim();
          const eff = em[2].toLowerCase();
          setting = setting ? `${eff}, ${setting}` : eff;
        }
        if (/^Qwen3-235BA22B$/i.test(model)) model = "Qwen3-235B-A22B";
        const metrics: Record<string, number> = {};
        const cr = firstNum(r[1]); if (cr !== undefined) metrics.crossRepo = round(cr, 2);
        const df = firstNum(r[2]); if (df !== undefined) metrics.domainFix = round(df, 2);
        const dm = firstNum(r[3]); if (dm !== undefined) metrics.depMigrate = round(dm, 2);
        const dr = firstNum(r[4]); if (dr !== undefined) metrics.doc2Repo = round(dr, 2);
        rows.push({
          model: guardSnapshot(model),
          score: round(avg, 2),
          ...(curHarness ? { harness: curHarness } : {}),
          ...(setting ? { setting } : {}),
          ...(Object.keys(metrics).length ? { metrics } : {}),
        });
      }
    }
    if (rows.length < 25) throw new Error(`beyondswe: expected >=25 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
