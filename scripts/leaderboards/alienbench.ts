import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, firstNum, guardSnapshot, isRefRow, parseLtxTables, round } from '../lib/boards/np-ax2-tables.ts';

// Full model identifiers reported in Table 8 of the paper
const MODEL_MAP: Record<string, string> = {
  'Qwen3.8': 'Qwen3.8-27B',
  'Ministral 3': 'Ministral-3-14B-2512',
  'DeepSeek V4.1 Flash': 'DeepSeek-V4.1-Flash',
};

const board: Leaderboard = {
  benchmark: 'alienbench',
  static: 'paper',
  url: 'https://arxiv.org/abs/2611.09094',
  feed: 'https://arxiv.org/html/2611.09094',
  terms: 'Table 3 (with full model IDs from Table 8) from the AlienBench paper (arXiv:2611.09094, CC BY 4.0).',
  headline: 'Overall Ward Departure Score scaled to percentage of the 10-point maximum across six structured imagination conditions.',
  stats: {
    wdsPer100Tokens: { name: 'WDS per 100 completion tokens', unit: 'score', note: 'Table 3 reports the unscaled Ward Departure Score per 100 completion tokens.' },
    wdsRaw: { name: 'Overall WDS (0 to 10)', unit: 'score' },
    baseWds: { name: 'Baseline WDS', unit: 'score' },
    detailWds: { name: 'Detail WDS', unit: 'score' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml('2611.09094');
    const tables = parseLtxTables(html);
    const tbl = tables.find((t) => /Table\s+3\b/i.test(t.caption) && /Ward Departure Scores/i.test(t.caption));
    if (!tbl) throw new Error('AlienBench Table 3 not found');
    if (tbl.rows[0]?.[2] !== 'WDS / 100 token') throw new Error('AlienBench token column changed');
    function interval(cell: string) {
      const m = /^(\d+\.\d+)\s*\[(\d+\.\d+),\s*(\d+\.\d+)\]$/.exec(cell);
      if (!m || !(Number(m[2]) <= Number(m[1]) && Number(m[1]) <= Number(m[3]))) throw new Error('Invalid WDS interval');
      return { value: Number(m[1]), low: Number(m[2]), high: Number(m[3]) };
    }
    const rows: LeaderboardRow[] = [];
    for (const r of tbl.rows) {
      const name = r[0]?.trim() ?? '';
      if (!name || isRefRow(name)) continue;
      const wds = firstNum(r[1]);
      if (wds === undefined) continue;
      const overall = interval(r[1]), normalized = interval(r[2]);
      rows.push({
        // The headline uses 0–100. The token-normalized score and its own bounds stay on the paper scale.
        low: round(overall.low * 10, 1),
        high: round(overall.high * 10, 1),
        model: guardSnapshot(MODEL_MAP[name] ?? name),
        score: round(wds * 10, 1),
        metrics: {
          wdsPer100Tokens: normalized.value,
          wdsPer100TokensLow: normalized.low,
          wdsPer100TokensHigh: normalized.high,
          wdsRaw: wds,
          ...(firstNum(r[3]) !== undefined ? { baseWds: firstNum(r[3])! } : {}),
          ...(firstNum(r[8]) !== undefined ? { detailWds: firstNum(r[8])! } : {}),
        },
      });
    }
    return rows;
  },
};

export default board;
