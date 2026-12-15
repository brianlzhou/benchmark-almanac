import type { Leaderboard, LeaderboardRow } from "./types.ts";
import { cleanModel, findTable, firstNum, fetchHtml, parseLtxTables } from "../lib/boards/np-ax3-tables.ts";

const ARXIV = "2607.06306";

export default {
  benchmark: "ui2app",
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Overall Interaction Inference Score (IIS, %) and category breakdowns from Table 2 of UI2App (arXiv:${ARXIV}).`,
  static: "paper",
  headline: "Overall Interaction Inference Score (IIS, %) across 45 multi-route web applications",
  parts: {
    content: { name: "Content IIS" },
    commerce: { name: "Commerce IIS" },
    admin: { name: "Admin IIS" },
    specialty: { name: "Specialty IIS" },
  },
  stats: {
    exec1: { name: "EXEC@1", unit: "%" },
    exec3: { name: "EXEC@3", unit: "%" },
    vfs: { name: "Visual Fidelity Score", unit: "%" },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchHtml(`https://arxiv.org/html/${ARXIV}`);
    const table = findTable(parseLtxTables(html), /^Table\s+2\b/i);
    const catKey: Record<string, string> = {
      Content: "content",
      Commerce: "commerce",
      Admin: "admin",
      Specialty: "specialty",
    };
    const byModel = new Map<string, Record<string, number>>();
    const rows: LeaderboardRow[] = [];
    for (const r of table.rows.slice(2)) {
      const cat = cleanModel(r[0]);
      const model = cleanModel(r[1]);
      const iis = firstNum(r[10]);
      if (!model || iis == null) continue;
      if (catKey[cat]) {
        const entry = byModel.get(model) ?? {};
        entry[catKey[cat]] = iis;
        byModel.set(model, entry);
      } else if (cat === "Overall") {
        const metrics: Record<string, number> = { ...(byModel.get(model) ?? {}) };
        const e1 = firstNum(r[2]);
        const e3 = firstNum(r[3]);
        const vfs = firstNum(r[9]);
        if (e1 != null) metrics.exec1 = e1;
        if (e3 != null) metrics.exec3 = e3;
        if (vfs != null) metrics.vfs = vfs;
        rows.push({ model, score: iis, metrics });
      }
    }
    return rows;
  },
} satisfies Leaderboard;
