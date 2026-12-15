import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, firstNum, guardSnapshot, isRefRow, parseLtxTables } from '../lib/boards/np-ax5-tables.ts';

function normalizeModel(raw: string): string {
  const s = raw.trim();
  if (/^GPT-o3$/i.test(s)) return 'o3';
  if (/^Qwen3-VL-235B-T$/i.test(s)) return 'Qwen3-VL-235B-A22B-Thinking';
  if (/^Qwen3-VL-235B-I$/i.test(s)) return 'Qwen3-VL-235B-A22B-Instruct';
  if (/^Qwen3-VL-(\d+B)-T$/i.test(s)) return s.replace(/-T$/i, '-Thinking');
  if (/^Qwen3-VL-(\d+B)-I$/i.test(s)) return s.replace(/-I$/i, '-Instruct');
  return guardSnapshot(s);
}

const board: Leaderboard = {
  benchmark: 'wildtablebench',
  static: 'paper',
  url: 'https://arxiv.org/abs/2605.01018',
  feed: 'https://arxiv.org/html/2605.01018',
  terms: 'Table 2 from the WildTableBench paper (arXiv:2605.01018, CC BY 4.0).',
  headline: 'Overall accuracy across 928 manually verified real-world table image questions spanning five categories.',
  aliases: {
    'Qwen3-VL-235B-A22B-Thinking': 'qwen3-vl-235b-a22b',
  },
  parts: {
    c1: 'C1 Cell-Level',
    c2: 'C2 Numerical',
    c3: 'C3 Verification',
    c4: 'C4 Hypothetical',
    c5: 'C5 Color',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml('2605.01018');
    const tables = parseLtxTables(html);
    const tbl = tables.find((t) => /Table\s+2\b/i.test(t.caption) && /Accuracy.*WildTableBench/i.test(t.caption));
    if (!tbl) throw new Error('WildTableBench Table 2 not found');
    const rows: LeaderboardRow[] = [];
    for (const r of tbl.rows.slice(2)) {
      const raw = r[0]?.trim() ?? '';
      if (!raw || /^(?:Model|Proprietary|Open-source)/i.test(raw) || isRefRow(raw)) continue;
      const c1 = firstNum(r[5]);
      const c2 = firstNum(r[10]);
      const c3 = firstNum(r[14]);
      const c4 = firstNum(r[18]);
      const c5 = firstNum(r[22]);
      const overall = firstNum(r[23]);
      if (overall === undefined) continue;
      rows.push({
        model: normalizeModel(raw),
        score: overall,
        metrics: {
          ...(c1 !== undefined ? { c1 } : {}),
          ...(c2 !== undefined ? { c2 } : {}),
          ...(c3 !== undefined ? { c3 } : {}),
          ...(c4 !== undefined ? { c4 } : {}),
          ...(c5 !== undefined ? { c5 } : {}),
        },
      });
    }
    return rows;
  },
};

export default board;
