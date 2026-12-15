import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, parseLtxTables, firstNum, guardSnapshot, isRefRow, round } from '../lib/boards/pb2-ax8-tables.ts';

const ARXIV = '2510.04767';

// Section 6 cites Qwen3 technical report (Yang et al., 2025a) for Qwen3 4B, Qwen2.5 3B/7B, Llama 3.1 8B, Llama 3.2 3B, Claude 3.5 Haiku, and Mercury.
const MODEL_MAP: Record<string, string> = {
  'LLaDA': 'LLaDA-8B-Instruct',
  'LLaDA 1.5': 'LLaDA-1.5-8B',
  'Dream 7B': 'Dream-7B-Instruct',
  'DiffuCoder': 'DiffuCoder-7B-Instruct',
  'Qwen2.5 3B': 'Qwen2.5-3B-Instruct',
  'Qwen2.5 7B': 'Qwen2.5-7B-Instruct',
  'Qwen3 4B': 'Qwen3-4B (snapshot unspecified)',
  'Llama 3.1 8B': 'Llama-3.1-8B-Instruct',
  'Llama 3.2 3B': 'Llama-3.2-3B-Instruct',
  'Claude Haiku 3.5': 'Claude 3.5 Haiku',
};

export default {
  benchmark: 'parallelbench',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from ParallelBench (arXiv:${ARXIV}, arXiv.org perpetual non-exclusive license) HTML Tables 7, 8, and 9.`,
  headline: 'The paper reports Waiting Line, Text Writing, and Puzzle suites separately, so this is the unweighted macro-average (%) across those three category averages from Tables 7, 8, and 9.',
  parts: {
    waitingLine: { name: 'Waiting Line Avg', group: 'Category' },
    textWriting: { name: 'Text Writing Avg', group: 'Category' },
    puzzle: { name: 'Puzzle Avg', group: 'Category' },
    sudoku: { name: 'Sudoku', group: 'Puzzle' },
    latinSquare: { name: 'Latin Square', group: 'Puzzle' },
    w2sEasy: { name: 'Words-to-Sentence Easy Acc', group: 'Text Writing' },
    w2sMedium: { name: 'Words-to-Sentence Medium Acc', group: 'Text Writing' },
    w2sHard: { name: 'Words-to-Sentence Hard Acc', group: 'Text Writing' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const tables = parseLtxTables(html);
    const t7 = tables.find((x) => /Table 7\b/i.test(x.caption) && /Waiting Line/i.test(x.caption));
    const t8 = tables.find((x) => /Table 8\b/i.test(x.caption) && /Text Writing/i.test(x.caption));
    const t9 = tables.find((x) => /Table 9\b/i.test(x.caption) && /Puzzle/i.test(x.caption));
    if (!t7 || !t8 || !t9) throw new Error('parallelbench: Tables 7, 8, or 9 not found');

    const wlMap = new Map<string, number>();
    for (const r of t7.rows.slice(2)) {
      const raw = (r[0] ?? '').trim();
      if (!raw || isRefRow(raw)) continue;
      const vals = r.slice(1, 11).map(firstNum);
      if (vals.length === 10 && vals.every((v) => v !== undefined)) {
        const nums = vals as number[];
        wlMap.set(raw, round(nums.reduce((a, b) => a + b, 0) / 10, 2));
      }
    }

    type TwRec = { avg: number; w2sEasy: number; w2sMedium: number; w2sHard: number };
    const twMap = new Map<string, TwRec>();
    for (const r of t8.rows.slice(3)) {
      const raw = (r[0] ?? '').trim();
      if (!raw || isRefRow(raw)) continue;
      const vals = r.slice(1, 12).map(firstNum);
      if (vals.length === 11 && vals.every((v) => v !== undefined)) {
        const [pG, pB, pBl, sG, sR, eG, eA, mG, mA, hG, hA] = vals as number[];
        const paraphrase = (pG + pB + pBl) / 3;
        const summarize = (sG + sR) / 2;
        const w2sE = (eG + eA) / 2;
        const w2sM = (mG + mA) / 2;
        const w2sH = (hG + hA) / 2;
        twMap.set(raw, {
          avg: round((paraphrase + summarize + w2sE + w2sM + w2sH) / 5, 2),
          w2sEasy: round(eA, 2),
          w2sMedium: round(mA, 2),
          w2sHard: round(hA, 2),
        });
      }
    }

    const pzMap = new Map<string, { avg: number; sudoku: number; latinSquare: number }>();
    for (const r of t9.rows.slice(2)) {
      const raw = (r[0] ?? '').trim();
      if (!raw || isRefRow(raw)) continue;
      const sud = firstNum(r[1]);
      const lat = firstNum(r[2]);
      if (sud !== undefined && lat !== undefined) {
        pzMap.set(raw, {
          avg: round((sud + lat) / 2, 2),
          sudoku: round(sud, 2),
          latinSquare: round(lat, 2),
        });
      }
    }

    const rows: LeaderboardRow[] = [];
    for (const [raw, wl] of wlMap) {
      const tw = twMap.get(raw);
      const pz = pzMap.get(raw);
      if (!tw || !pz) continue;
      const score = round((wl + tw.avg + pz.avg) / 3, 2);
      rows.push({
        model: guardSnapshot(MODEL_MAP[raw] ?? raw),
        score,
        metrics: {
          waitingLine: wl,
          textWriting: tw.avg,
          puzzle: pz.avg,
          sudoku: pz.sudoku,
          latinSquare: pz.latinSquare,
          w2sEasy: tw.w2sEasy,
          w2sMedium: tw.w2sMedium,
          w2sHard: tw.w2sHard,
        },
      });
    }
    if (rows.length < 11) throw new Error(`parallelbench: expected >=11 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
