import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, firstNum, parseLtxTables, round } from '../lib/boards/pb2-ax10-tables.ts';

const ARXIV_ID = '2602.02760';

function signedNum(raw: string | undefined): number | undefined {
  if (!raw) return undefined;
  const cleaned = raw.replace(/-\s+(\d)/g, '-$1').trim();
  if (/^[-–—]+$/.test(cleaned)) return undefined;
  return firstNum(cleaned);
}

const board: Leaderboard = {
  benchmark: 'wildgrid',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV_ID}`,
  feed: `https://arxiv.org/html/${ARXIV_ID}`,
  terms: 'arXiv.org perpetual non-exclusive license (arXiv:2602.02760)',
  headline: 'Mean task success rate (%) across 6x6, 8x8, and 10x10 non-stationary WildGrid environments (Table 1)',
  parts: {
    acc6x6: { name: '6x6 Success Rate', group: 'Grid Size', unit: '%', better: 'higher' },
    acc8x8: { name: '8x8 Success Rate', group: 'Grid Size', unit: '%', better: 'higher' },
    acc10x10: { name: '10x10 Success Rate', group: 'Grid Size', unit: '%', better: 'higher' },
  },
  stats: {
    score6x6: { name: '6x6 Episode Score', unit: 'score', better: 'higher' },
    score8x8: { name: '8x8 Episode Score', unit: 'score', better: 'higher' },
    score10x10: { name: '10x10 Episode Score', unit: 'score', better: 'higher' },
    steps6x6: { name: '6x6 Steps', unit: 'count', better: 'lower' },
    steps8x8: { name: '8x8 Steps', unit: 'count', better: 'lower' },
    steps10x10: { name: '10x10 Steps', unit: 'count', better: 'lower' },
  },
  aliases: {
    'GPT-5.2': 'gpt-5-2',
    'GPT-5 mini': 'gpt-5-mini',
    'Gemini-3 Pro': 'gemini-3-pro',
    'Gemini-3 Flash': 'gemini-3-flash',
    'Qwen3-235B-A22B': 'qwen3-235b-a22b',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV_ID);
    const tbl = parseLtxTables(html).find((t) => /Table 1:/i.test(t.caption) && /modifiers active/i.test(t.caption));
    if (!tbl) throw new Error('WildGrid Table 1 not found');

    const rows: LeaderboardRow[] = [];
    for (const r of tbl.rows) {
      const raw = r[0]?.trim() ?? '';
      if (!raw || /^Model$/i.test(raw)) continue;
      const a6 = signedNum(r[1]);
      const a8 = signedNum(r[4]);
      const a10 = signedNum(r[7]);
      if (a6 === undefined || a8 === undefined || a10 === undefined) continue;

      // Section 3 explicitly identifies Table 1's "Qwen3" as Qwen3-235B-A22B (Yang et al., 2025) (non-thinking)
      const isQwen3 = /^Qwen3$/i.test(raw);
      const model = isQwen3 ? 'Qwen3-235B-A22B' : raw;
      const setting = isQwen3 ? 'non-thinking' : undefined;

      const metrics: Record<string, number> = {
        acc6x6: a6,
        acc8x8: a8,
        acc10x10: a10,
      };
      const s6 = signedNum(r[2]);
      const st6 = signedNum(r[3]);
      const s8 = signedNum(r[5]);
      const st8 = signedNum(r[6]);
      const s10 = signedNum(r[8]);
      const st10 = signedNum(r[9]);
      if (s6 !== undefined) metrics.score6x6 = s6;
      if (s8 !== undefined) metrics.score8x8 = s8;
      if (s10 !== undefined) metrics.score10x10 = s10;
      if (st6 !== undefined) metrics.steps6x6 = st6;
      if (st8 !== undefined) metrics.steps8x8 = st8;
      if (st10 !== undefined) metrics.steps10x10 = st10;

      rows.push({
        model,
        ...(setting ? { setting } : {}),
        score: round((a6 + a8 + a10) / 3, 2),
        metrics,
      });
    }
    return rows;
  },
};

export default board;
