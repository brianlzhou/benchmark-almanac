import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, firstNum, guardSnapshot, isRefRow, parseLtxTables, round } from '../lib/boards/np-ax5-tables.ts';

function normalizeModel(raw: string): string {
  const s = raw.trim();
  // Table 3 has a typo "Qwen3.5-3.5B-A3B" for "Qwen3.5-35B-A3B" (verified in Tables 5 and 6 of arXiv:2604.25231).
  if (/^Qwen3\.5-3\.5B-A3B$/i.test(s)) return 'Qwen3.5-35B-A3B';
  if (/^Llama4-Maverick-17B-IT$/i.test(s)) return 'Llama 4 Maverick';
  return guardSnapshot(s);
}

const DOMAIN_KEYS = ['chartqa', 'circuitVqa', 'infovqa', 'mapiq', 'mapwise', 'ai2d'] as const;

const board: Leaderboard = {
  benchmark: 'dragon',
  static: 'paper',
  url: 'https://arxiv.org/abs/2604.25231',
  feed: 'https://arxiv.org/html/2604.25231',
  terms: 'Table 3 from the DRAGON paper (arXiv:2604.25231, CC BY 4.0).',
  headline: 'Plain mean Max-Pair IoU (MP IoU %) across all six diagram domains averaged over EDGE, SAGE, and VERGE prompting.',
  parts: {
    chartqa: 'ChartQA MP IoU',
    circuitVqa: 'Circuit-VQA MP IoU',
    infovqa: 'InfoVQA MP IoU',
    mapiq: 'MapIQ MP IoU',
    mapwise: 'MapWise MP IoU',
    ai2d: 'AI2D MP IoU',
  },
  stats: {
    meanGIou: { name: 'Mean Grounding IoU', unit: '%', better: 'higher' },
    meanF1: { name: 'Mean Localization F1', unit: '%', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml('2604.25231');
    const tables = parseLtxTables(html);
    const tbl = tables.find((t) => /Table\s+3\b/i.test(t.caption) && /Model-level grounding performance/i.test(t.caption));
    if (!tbl) throw new Error('DRAGON Table 3 not found');
    const rows: LeaderboardRow[] = [];
    for (const r of tbl.rows.slice(2)) {
      const raw = r[0]?.trim() ?? '';
      if (!raw || /^Model$/i.test(raw) || isRefRow(raw)) continue;
      const mps: number[] = [];
      const gs: number[] = [];
      const f1s: number[] = [];
      const metrics: Record<string, number> = {};
      for (let d = 0; d < DOMAIN_KEYS.length; d++) {
        const mp = firstNum(r[1 + d * 3]);
        const g = firstNum(r[2 + d * 3]);
        const f1 = firstNum(r[3 + d * 3]);
        if (mp !== undefined) {
          mps.push(mp);
          metrics[DOMAIN_KEYS[d]] = mp;
        }
        if (g !== undefined) gs.push(g);
        if (f1 !== undefined) f1s.push(f1);
      }
      if (mps.length < 6) continue;
      const score = round(mps.reduce((a, b) => a + b, 0) / mps.length, 2);
      if (gs.length === 6) metrics.meanGIou = round(gs.reduce((a, b) => a + b, 0) / 6, 2);
      if (f1s.length === 6) metrics.meanF1 = round(f1s.reduce((a, b) => a + b, 0) / 6, 2);
      rows.push({
        model: normalizeModel(raw),
        score,
        metrics,
      });
    }
    return rows;
  },
};

export default board;
