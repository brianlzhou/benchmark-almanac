import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { cleanCell, parseHtmlTables, firstNum, guardSnapshot, isRefRow } from '../lib/boards/np-r1-tables.ts';

const SITE = 'https://vistaqa.github.io';

const PARTS: [string, string, number][] = [
  ['identification', 'Identification', 2],
  ['attribute', 'Attribute', 3],
  ['ocr', 'OCR', 4],
  ['spatial', 'Spatial', 5],
  ['counting', 'Counting', 6],
  ['comparison', 'Comparison', 7],
];

export default {
  benchmark: 'vistaqa',
  static: 'paper',
  url: SITE,
  feed: SITE,
  terms: 'Evaluation scores reported on the official VistaQA project leaderboard (arXiv:2605.20676).',
  headline: 'Overall accuracy (%) across six visual-grounding QA categories from the official VistaQA project leaderboard.',
  parts: Object.fromEntries(PARTS.map(([k, label]) => [k, label])),
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchText(SITE);
    const tables = parseHtmlTables(html);
    const t = tables.find(
      (g) => g.length >= 10 && /Model/i.test(g[0]?.[0] ?? '') && /Overall/i.test(g[0]?.[1] ?? '') && /Identification/i.test(g[0]?.[2] ?? ''),
    );
    if (!t) throw new Error('vistaqa: leaderboard table not found');
    const rows: LeaderboardRow[] = [];
    for (const r of t.slice(1)) {
      if (r.length < 8) continue;
      const raw = cleanCell(r[0] ?? '')
        .replace(/^\d{1,2}\s+/, '')
        .replace(/\s+MLLM\s*\+\s*SAM3\s*$/i, '')
        .trim();
      if (!raw || isRefRow(raw)) continue;
      const overall = firstNum(r[1]);
      if (overall === undefined) continue;
      const metrics: Record<string, number> = {};
      for (const [k, , col] of PARTS) {
        const v = firstNum(r[col]);
        if (v !== undefined) metrics[k] = v;
      }
      rows.push({ model: guardSnapshot(raw), score: overall, metrics });
    }
    if (rows.length < 10) throw new Error(`vistaqa: expected >=10 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
