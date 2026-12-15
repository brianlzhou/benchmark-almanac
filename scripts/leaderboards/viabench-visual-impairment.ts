import type { Leaderboard, LeaderboardRow } from "./types.ts";
import { cleanModel, findTable, firstNum, fetchHtml, guardSnapshot, parseLtxTables } from "../lib/boards/np-ax3-tables.ts";

const ARXIV = "2607.14660";
const ALIAS: Record<string, string> = {
  "GPT-5-0806": "GPT-5",
  "GPT-4o-0806": "gpt-4o-2024-08-06",
  "Qwen2.5VL-3B": "Qwen2.5-VL-3B-Instruct",
  "Qwen2.5VL-7B": "Qwen2.5-VL-7B-Instruct",
};

export default {
  benchmark: "viabench-visual-impairment",
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Overall assistive video score (%) and task breakdowns from Table 2 of VIABench (arXiv:${ARXIV}).`,
  static: "paper",
  headline: "Overall accuracy (%) across Proactive Reminder, VQA, and Vision-Guided Interaction",
  parts: {
    proactiveReminder: { name: "Proactive Reminder Avg" },
    vqa: { name: "VQA" },
    vgi: { name: "Vision-Guided Interaction" },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchHtml(`https://arxiv.org/html/${ARXIV}`);
    const table = findTable(parseLtxTables(html), /^Table\s+2\b/i);
    const rows: LeaderboardRow[] = [];
    let open: boolean | undefined;
    for (const r of table.rows.slice(2)) {
      // A new section ends the previous mark, even if the new heading says nothing about weights.
      if (r[0]?.trim() && r.slice(1).every((v) => !v?.trim())) {
        const heading = r[0].trim();
        if (/^Open-source Multimodal Models - (?:Offline|Online)$/i.test(heading)) open = true;
        else if (/^Proprietary Multimodal Models - Offline$/i.test(heading)) open = false;
        else open = undefined;
        continue;
      }
      if (r.length < 26) continue;
      const raw = cleanModel(r[0]);
      const score = firstNum(r[1]);
      if (!raw || score == null) continue;
      const model = guardSnapshot(ALIAS[raw] ?? raw);
      const metrics: Record<string, number> = {};
      const pr = firstNum(r[23]);
      const vqa = firstNum(r[24]);
      const vgi = firstNum(r[25]);
      if (pr != null) metrics.proactiveReminder = pr;
      if (vqa != null) metrics.vqa = vqa;
      if (vgi != null) metrics.vgi = vgi;
      rows.push({ model, ...(open !== undefined ? { open } : {}), score, metrics });
    }
    return rows;
  },
} satisfies Leaderboard;
