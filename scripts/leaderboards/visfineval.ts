import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { cleanCell, parseMdTables, firstNum, guardSnapshot, isRefRow, round } from '../lib/boards/np-r2-tables.ts';

const REPO = 'https://github.com/SUFE-AIFLM-Lab/VisFinEval';
const FEED = 'https://raw.githubusercontent.com/SUFE-AIFLM-Lab/VisFinEval/main/README.md';

// README results header, in published order. Extract only reported columns.
// The dataset description includes other tasks without separate result columns.
const tasks = ['FDS', 'CCA', 'FIA', 'FERI', 'SSSB', 'FIE', 'FSR', 'FSA', 'FMSA', 'FSO', 'FRPA', 'FDRI', 'AAA'];

export default {
  benchmark: 'visfineval',
  static: 'paper',
  aliases: { 'Gemini-2.5-pro-exp-03-25': 'gemini-2-5-pro-mar-2025' },
  url: REPO,
  feed: FEED,
  terms: 'Static paper results published in the VisFinEval repository README (arXiv:2508.09641).',
  headline: 'VisFinEval weighted overall accuracy (WA, %) across 15,848 Chinese multimodal financial QA pairs from the repository README.',
  parts: Object.fromEntries(tasks.map((code) => [code.toLowerCase(), {
    name: code === 'FSR' ? 'Financial Seal Recognition (FSR)' : code, unit: '%', group: 'Task',
  }])),
  async fetch(): Promise<LeaderboardRow[]> {
    const md = await fetchText(FEED);
    const t = parseMdTables(md).find(
      (g) => /\bfds\b/i.test((g[0] ?? []).join(' ')) && /\bwa\b/i.test((g[0] ?? []).join(' ')),
    );
    if (!t) throw new Error('visfineval: WA results table not found');
    const waIdx = t[0].findIndex((h) => /^wa$/i.test(cleanCell(h)));
    if (waIdx < 0) throw new Error('visfineval: WA column not found');

    const headers = t[0].map((v) => cleanCell(v));
    if (headers[1] !== 'Size' || headers.slice(3, waIdx).join('|') !== tasks.join('|'))
      throw new Error('visfineval: task columns changed');
    const rows: LeaderboardRow[] = [];
    for (const r of t.slice(1)) {
      const name = cleanCell(r[0] ?? '');
      if (!name || isRefRow(name)) continue;
      const wa = firstNum(r[waIdx]);
      if (wa === undefined) continue;
      const model = /^Qwen-VL-max-latest$/i.test(name) ? 'Qwen-VL-Max-Latest (snapshot unspecified)' : guardSnapshot(name);
      const size = cleanCell(r[1]).match(/^(\d+(?:\.\d+)?)B$/);
      const metrics = Object.fromEntries(tasks.map((code, index) => {
        const cell = cleanCell(r[index + 3]);
        if (!/^\d+(?:\.\d+)?$/.test(cell) || Number(cell) > 100)
          throw new Error('visfineval: unexpected ' + code + ' result for ' + name);
        return [code.toLowerCase(), Number(cell)];
      }));
      rows.push({ model, score: round(wa, 1), metrics, ...(size ? { params: Number(size[1]) } : {}) });
    }
    if (rows.length < 15) throw new Error(`visfineval: expected >=15 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
