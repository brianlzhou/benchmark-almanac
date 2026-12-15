import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText, parseHtmlTables, num, guardUndated } from '../lib/boards/np-cr-tables.ts';

const URL = 'https://bigdocs.github.io';

const PARTS: [string, string, number][] = [
  ['chart2md', 'Chart2MD', 1],
  ['chart2cap', 'Chart2Caption', 2],
  ['image2flowGraphviz', 'Image2Flow (GraphViz)', 3],
  ['image2flowJson', 'Image2Flow (JSON)', 4],
  ['gui2sum', 'GUI2Summary', 5],
  ['gui2intent', 'GUI2UserIntent', 6],
  ['image2svg', 'Image2SVG', 7],
  ['screenshot2html', 'Screenshot2HTML', 8],
  ['table2latex', 'Table2LaTeX', 9],
  ['guiVqa', 'GUI-VQA', 10],
];

function cleanModel(raw: string): string {
  if (/\+\s*BigDocs/i.test(raw)) {
    return raw.replace(/\s*\(Ours\)/gi, '').replace(/\s*\(base\)/gi, '-Base').replace(/\s*\+\s*BigDocs/gi, '-BigDocs').trim();
  }
  return guardUndated(raw);
}

export default {
  benchmark: 'bigdocs-bench',
  static: 'paper',
  url: URL,
  feed: URL,
  terms: 'Static paper evaluation table published on the official BigDocs project website (bigdocs.github.io, ICLR 2025).',
  headline: 'Average score across all ten BigDocs-Bench document, GUI, and image-to-code tasks from the official project website.',
  aliases: {
    'Qwen2-VL-2B': 'qwen2-vl-2b-instruct',
    'Phi3.5-V-4B': 'phi-3-5-vision-instruct',
    'Idefics2-8B': 'idefics2-8b',
    'Llama-3.2.90B': 'llama-3-2-90b',
    'Qwen2-VL-72B': 'qwen2-vl-72b-instruct',
  },
  parts: Object.fromEntries(PARTS.map(([k, label]) => [k, label])),
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchText(URL);
    const tbl = parseHtmlTables(html).find(
      (t) => /Chart2MD/i.test(t[0]?.[1] ?? '') && /Avg\. Score/i.test(t[0]?.[11] ?? ''),
    );
    if (!tbl) throw new Error('bigdocs-bench: results table not found');
    const rows: LeaderboardRow[] = [];
    for (const r of tbl.slice(1)) {
      const raw = (r[0] ?? '').trim();
      const score = num(r[11]);
      if (!raw || score === undefined) continue;
      const metrics: Record<string, number> = {};
      for (const [k, , idx] of PARTS) {
        const v = num(r[idx]);
        if (v !== undefined) metrics[k] = v;
      }
      rows.push({ model: cleanModel(raw), score, metrics });
    }
    if (rows.length < 10) throw new Error(`bigdocs-bench: expected >=10 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
