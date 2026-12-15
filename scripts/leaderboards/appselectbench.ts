import type { Leaderboard, LeaderboardRow } from "./types.ts";
import { fetchArxivHtml, parseLtxTables, firstNum, guardSnapshot, isRefRow, round } from "../lib/boards/np-ax7-tables.ts";

const ARXIV = "2511.19957";

function normalizeModel(raw: string): string {
  const s = raw.trim();
  if (/^Lamma-3-8B$/i.test(s)) return "Llama-3-8B";
  if (/^Qwen-2\.5-7B-Instruct$/i.test(s)) return "Qwen2.5-7B-Instruct";
  return guardSnapshot(s);
}

const CAT_KEYS: Record<string, string> = {
  "Browsers & Search": "browsersSearch",
  "Communication & Collaboration": "communicationCollaboration",
  "Office & Knowledge Work": "officeKnowledge",
  "Cloud Storage & Repos": "cloudStorage",
  "Developer & Sysadmin Tools": "developerSysadmin",
  "Creative & Content Production": "creativeContent",
  "Music & Media Players": "musicMedia",
  "Streaming & Social Video": "streamingVideo",
  "Gaming & Game Utilities": "gaming",
  "Windows Core Apps & System Utilities": "windowsCore",
  "AI Assistants": "aiAssistants",
};

export default {
  benchmark: "appselectbench",
  static: "paper",
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from AppSelectBench (arXiv:${ARXIV}, CC BY 4.0) HTML Tables 2, 4, 5, and 6.`,
  headline: "AppSelectBench overall application selection accuracy (%) across 100 desktop applications under zero-shot, few-shot, and Retrieval-Augmented Selection (RAS) from Tables 2 and 4 through 6 (reported proportions scaled to percent).",
  parts: {
    browsersSearch: "Browsers & Search",
    communicationCollaboration: "Communication & Collaboration",
    officeKnowledge: "Office & Knowledge Work",
    cloudStorage: "Cloud Storage & Repos",
    developerSysadmin: "Developer & Sysadmin Tools",
    creativeContent: "Creative & Content Production",
    musicMedia: "Music & Media Players",
    streamingVideo: "Streaming & Social Video",
    gaming: "Gaming & Game Utilities",
    windowsCore: "Windows Core Apps & System Utilities",
    aiAssistants: "AI Assistants",
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const tables = parseLtxTables(html);
    const t2 = tables.find((x) => /Table 2\b/i.test(x.caption) && /all application categories/i.test(x.caption));
    const detailTables = tables.filter((x) => /Table [456]\b/i.test(x.caption) && /Accuracy results/i.test(x.caption));
    if (!t2) throw new Error("appselectbench: Table 2 not found");

    const toPct = (v: number) => round(v <= 1 ? v * 100 : v, 1);

    // Collect per-category scores from Tables 4, 5, 6 keyed by `${model}|${setting}`
    const partMap = new Map<string, Record<string, number>>();
    for (const dt of detailTables) {
      let curCat = "";
      let curType = "";
      for (const r of dt.rows.slice(2)) {
        const c0 = (r[0] ?? "").trim();
        const c1 = (r[1] ?? "").trim();
        if (c0) curCat = c0;
        if (c1) curType = c1;
        if (!/^LLM$/i.test(curType)) continue;
        const partKey = CAT_KEYS[curCat];
        if (!partKey) continue;
        const raw = (r[2] ?? "").trim();
        if (!raw || isRefRow(raw)) continue;
        const model = normalizeModel(raw);
        const vals: [string, number | undefined][] = [
          ["zero-shot", firstNum(r[3])],
          ["few-shot", firstNum(r[4])],
          ["RAS", firstNum(r[5])],
        ];
        for (const [setting, v] of vals) {
          if (v === undefined) continue;
          const k = `${model}|${setting}`;
          const m = partMap.get(k) ?? {};
          m[partKey] = toPct(v);
          partMap.set(k, m);
        }
      }
    }

    const rows: LeaderboardRow[] = [];
    let curType = "";
    for (const r of t2.rows.slice(2)) {
      const c0 = (r[0] ?? "").trim();
      if (c0) curType = c0;
      if (!/^LLM$/i.test(curType)) continue;
      const raw = (r[1] ?? "").trim();
      if (!raw || isRefRow(raw)) continue;
      const model = normalizeModel(raw);
      const setups: [string, number | undefined][] = [
        ["zero-shot", firstNum(r[2])],
        ["few-shot", firstNum(r[3])],
        ["RAS", firstNum(r[4])],
      ];
      for (const [setting, v] of setups) {
        if (v === undefined) continue;
        const metrics = partMap.get(`${model}|${setting}`);
        rows.push({
          model,
          setting,
          score: toPct(v),
          ...(metrics && Object.keys(metrics).length ? { metrics } : {}),
        });
      }
    }

    if (rows.length < 27) throw new Error(`appselectbench: expected >=27 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
