import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, parseLtxTables, firstNum, guardSnapshot, isRefRow, round } from '../lib/boards/np-ax7-tables.ts';

const ARXIV = '2512.02787';

const LITE_COLS: [number, string, string][] = [
  [1, 'failureDetection', 'Failure Detection'],
  [2, 'keyframeLoc', 'Failure Keyframe Localization'],
  [3, 'subtaskLoc', 'Failure Subtask Localization'],
  [4, 'typeId', 'Failure Type Identification'],
  [5, 'lowAvoid', 'Low-Level Avoidance'],
  [6, 'lowCorrect', 'Low-Level Correction'],
];

const HARD_COLS: [number, string, string][] = [
  [1, 'lowAvoidCot', 'Low-Level Avoidance (CoT)'],
  [2, 'lowCorrectCot', 'Low-Level Correction (CoT)'],
  [3, 'failureReason', 'Failure Reason'],
  [4, 'highAvoid', 'High-Level Avoidance'],
  [5, 'highCorrect', 'High-Level Correction'],
];

export default {
  benchmark: 'vifailback-bench',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from ViFailback-Bench (arXiv:${ARXIV}) HTML Tables 1, 2, and 3, arXiv.org perpetual non-exclusive license.`,
  headline: 'ViFailback-Bench overall accuracy (%) averaged across all 11 robotic manipulation failure diagnosis and correction tasks (6 Lite and 5 Hard) from Table 1, with split and per-task accuracies from Tables 1 to 3 in parts.',
  parts: {
    lite: { name: 'Lite (Closed-Ended)', group: 'Split' },
    hard: { name: 'Hard (Open-Ended)', group: 'Split' },
    ...Object.fromEntries(LITE_COLS.map(([, k, n]) => [k, { name: n, group: 'Lite Task' }])),
    ...Object.fromEntries(HARD_COLS.map(([, k, n]) => [k, { name: n, group: 'Hard Task' }])),
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const tables = parseLtxTables(html);
    const t1 = tables.find((x) => /Table 1\b/i.test(x.caption) && /overall model performance on ViFailback-Bench/i.test(x.caption));
    const t2 = tables.find((x) => /Table 2\b/i.test(x.caption) && /ViFailback-Bench Lite/i.test(x.caption));
    const t3 = tables.find((x) => /Table 3\b/i.test(x.caption) && /ViFailback-Bench Hard/i.test(x.caption));
    if (!t1) throw new Error('vifailback-bench: Table 1 not found');

    const mapCols = (t: typeof t1 | undefined, cols: [number, string, string][]) => {
      const m = new Map<string, Record<string, number>>();
      for (const r of (t?.rows ?? []).slice(2)) {
        const name = (r[0] ?? '').trim().toLowerCase();
        if (!name) continue;
        const rec: Record<string, number> = {};
        for (const [col, key] of cols) {
          const v = firstNum(r[col]);
          if (v !== undefined) rec[key] = round(v, 2);
        }
        if (Object.keys(rec).length) m.set(name, rec);
      }
      return m;
    };
    const liteMap = mapCols(t2, LITE_COLS);
    const hardMap = mapCols(t3, HARD_COLS);

    const rows: LeaderboardRow[] = [];
    let open: boolean | undefined;
    for (const r of t1.rows.slice(1)) {
      const raw = (r[0] ?? '').trim();
      if (/Models$/i.test(raw)) {
        open = raw === 'General Open-Source Models' ? true : raw === 'General Closed-Source Models' ? false : undefined;
        continue;
      }
      if (!raw || isRefRow(raw)) continue;
      const avg = firstNum(r[3]);
      if (avg === undefined) continue;
      const lk = raw.toLowerCase();
      const metrics: Record<string, number> = {
        ...(liteMap.get(lk) ?? {}),
        ...(hardMap.get(lk) ?? {}),
      };
      const lite = firstNum(r[1]); if (lite !== undefined) metrics.lite = round(lite, 2);
      const hard = firstNum(r[2]); if (hard !== undefined) metrics.hard = round(hard, 2);
      rows.push({
        ...(open !== undefined ? { open } : {}),
        model: guardSnapshot(raw),
        score: round(avg, 2),
        metrics,
      });
    }
    if (rows.length < 16) throw new Error(`vifailback-bench: expected >=16 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
