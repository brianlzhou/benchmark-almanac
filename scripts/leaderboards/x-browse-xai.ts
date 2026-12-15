// X Browse: the Grok 4.1 Fast launch table reports success percentages and average dollar cost per task. Use only X Browse columns, preserving the Agent Tools API harness.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { tables, num, text } from '../lib/html.ts';

const FEED = "https://x.ai/news/grok-4-1-fast";

function parseGridRows(figureHtml: string): string[][] {
  const rows: string[][] = [];
  const rowStarts = [...figureHtml.matchAll(/<div class="grid [^"]*"[^>]*>/g)];
  for (let i = 0; i < rowStarts.length; i++) {
    const start = rowStarts[i].index! + rowStarts[i][0].length;
    const end = i + 1 < rowStarts.length ? rowStarts[i + 1].index! : figureHtml.length;
    const chunk = figureHtml.slice(start, end);
    const cells: string[] = [];
    let depth = 0;
    let cellStart = -1;
    const tagRe = /<\/?div\b[^>]*>/g;
    let m: RegExpExecArray | null;
    while ((m = tagRe.exec(chunk)) !== null) {
      if (!m[0].startsWith('</')) {
        if (depth === 0) cellStart = m.index;
        depth++;
      } else {
        depth--;
        if (depth === 0 && cellStart >= 0) {
          cells.push(text(chunk.slice(cellStart, m.index + m[0].length)));
          cellStart = -1;
        }
      }
    }
    if (cells.length) rows.push(cells);
  }
  return rows;
}

const board: Leaderboard = {
  benchmark: "x-browse-xai", url: FEED, feed: FEED,
  terms: "Public xAI launch article under xAI site terms; only the permitted x.ai page is read.",
  async fetch() {
    const source = await fetchText(FEED);
    const rows: LeaderboardRow[] = [];
    const all = tables(source).map(t => t.map(r => r.map(c => c.text)));
    const table = all.find(t => t[0]?.some(h => /^X Browse/.test(h)));
    if (table) {
      for (const r of table.slice(2)) {
        if (r.length !== 7) continue;
        const score = num(r[5]);
        if (score === undefined) continue;
        rows.push({
          model: r[0].replace(/ Agent Tools API$/, ""),
          score,
          cost: num(r[6]),
          harness: r[0].endsWith("Agent Tools API") ? "Agent Tools API" : undefined,
        });
      }
    } else {
      const fig = [...source.matchAll(/<figure\b[\s\S]*?<\/figure>/g)].map(m => m[0]).find(f => /X Browse/.test(f));
      if (!fig) throw new Error("Missing X Browse results");
      const grid = parseGridRows(fig);
      const header = grid[0];
      const scoreRow = grid.find(r => /^X Browse\*?\s+Score$/i.test(r[0] ?? ''));
      const costRow = grid.find(r => /^X Browse\*?\s+Avg\.?\s*Cost$/i.test(r[0] ?? ''));
      if (!header || !scoreRow || header.length !== scoreRow.length) throw new Error("Missing X Browse grid rows");
      for (let i = 1; i < header.length; i++) {
        const score = num(scoreRow[i]);
        if (score === undefined) continue;
        const rawName = header[i].trim();
        const hasTools = /Agent Tools API$/i.test(rawName);
        rows.push({
          model: rawName.replace(/\s+Agent Tools API$/i, ""),
          score,
          cost: costRow ? num(costRow[i]) : undefined,
          harness: hasTools ? "Agent Tools API" : undefined,
        });
      }
    }
    if (!rows.length) throw new Error("No x-browse-xai score rows");
    return rows;
  },
};
export default board;
