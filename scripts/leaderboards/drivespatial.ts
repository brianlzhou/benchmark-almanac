import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, parseAllTables, firstNum, guardSnapshot, isRefRow } from '../lib/boards/np-ax4-tables.ts';

const ARXIV_ID = '2605.23176';

const MODEL_MAP: Record<string, string> = {
  'gemini-2 pro': 'Gemini 2.0 Pro Experimental',
  'llava-onevision-7b': 'LLaVA-OneVision-7B',
  'gemma-3-12b-it': 'Gemma 3 12B',
  'internvl-3.5 8b': 'InternVL3.5-8B',
  'internvl-3 8b': 'InternVL3-8B',
  'qwen3-vl 8b': 'Qwen3-VL-8B',
};

const board: Leaderboard = {
  benchmark: 'drivespatial',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV_ID}`,
  feed: `https://arxiv.org/html/${ARXIV_ID}`,
  terms: 'Main evaluation table overall spatiotemporal accuracy (%) across 15,600 DriveSpatial questions covering multi-view scene construction, spatial understanding, and reasoning.',
  parts: {
    constAcc: { name: 'Construction Acc', unit: '%', better: 'higher' },
    undersAcc: { name: 'Understanding Acc', unit: '%', better: 'higher' },
    reasAcc: { name: 'Reasoning Acc', unit: '%', better: 'higher' },
  },
  stats: {
    undersRmse: { name: 'Understanding RMSE', unit: 'score', better: 'lower' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV_ID);
    const tables = parseAllTables(html);
    const main = tables.find(
      (t) => t.rows.length >= 18 && /^Methods$/i.test((t.rows[0]?.[0] ?? '').trim()) && /^Rank$/i.test((t.rows[0]?.[1] ?? '').trim()),
    );
    if (!main) throw new Error('drivespatial: main results table not found');

    const out: LeaderboardRow[] = [];
    for (const r of main.rows.slice(2)) {
      const raw = (r[0] ?? '').trim();
      if (!raw || isRefRow(raw) || /^(?:Baselines|Frequency|Proprietary|Generalist|Specialist)$/i.test(raw)) continue;
      const score = firstNum(r[2]);
      if (score === undefined) continue;

      const model = guardSnapshot(MODEL_MAP[raw.toLowerCase()] ?? raw);
      const metrics: Record<string, number> = {};
      const cAcc = firstNum(r[3]);
      const uAcc = firstNum(r[4]);
      const uRmse = firstNum(r[5]);
      const rAcc = firstNum(r[6]);
      if (cAcc !== undefined) metrics.constAcc = cAcc;
      if (uAcc !== undefined) metrics.undersAcc = uAcc;
      if (uRmse !== undefined) metrics.undersRmse = uRmse;
      if (rAcc !== undefined) metrics.reasAcc = rAcc;

      out.push({
        model,
        score,
        ...(Object.keys(metrics).length ? { metrics } : {}),
      });
    }
    return out;
  },
};

export default board;
