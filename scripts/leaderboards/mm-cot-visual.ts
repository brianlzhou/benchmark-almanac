import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, parseLtxTables, firstNum, guardSnapshot, isRefRow, round } from '../lib/boards/np-ax7-tables.ts';

const ARXIV = '2512.08228';

const MODEL_MAP: Record<string, string> = {
  'Ovis-2.5': 'Ovis-2.5 (size unspecified)',
};

const ROW_PARTS: [string, string, string, string][] = [
  ['Image-Level Reasoning', 'Single', 'imgSingle', 'Image Single'],
  ['Image-Level Reasoning', 'Multi', 'imgMulti', 'Image Multi'],
  ['Short-Video Visual Reasoning', 'Easy', 'shortEasy', 'Short Video Easy'],
  ['Short-Video Visual Reasoning', 'Medium', 'shortMedium', 'Short Video Medium'],
  ['Short-Video Visual Reasoning', 'Hard', 'shortHard', 'Short Video Hard'],
  ['Short-Video Visual Reasoning', 'Extreme', 'shortExtreme', 'Short Video Extreme'],
  ['Medium-Video Visual Reasoning', 'Easy', 'medEasy', 'Medium Video Easy'],
  ['Medium-Video Visual Reasoning', 'Medium', 'medMedium', 'Medium Video Medium'],
  ['Medium-Video Visual Reasoning', 'Hard', 'medHard', 'Medium Video Hard'],
  ['Medium-Video Visual Reasoning', 'Extreme', 'medExtreme', 'Medium Video Extreme'],
  ['Long-Video Visual Reasoning', 'Easy', 'longEasy', 'Long Video Easy'],
  ['Long-Video Visual Reasoning', 'Medium', 'longMedium', 'Long Video Medium'],
  ['Long-Video Visual Reasoning', 'Hard', 'longHard', 'Long Video Hard'],
  ['Long-Video Visual Reasoning', 'Extreme', 'longExtreme', 'Long Video Extreme'],
];

const GROUP_NAME: Record<string, string> = {
  'Image-Level Reasoning': 'Image',
  'Short-Video Visual Reasoning': 'Short Video',
  'Medium-Video Visual Reasoning': 'Medium Video',
  'Long-Video Visual Reasoning': 'Long Video',
};

export default {
  benchmark: 'mm-cot-visual',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from MM-CoT (arXiv:${ARXIV}) HTML Table 1, licensed under CC BY 4.0.`,
  headline: 'MM-CoT overall visual chain-of-thought verification accuracy (%) from Table 1, with image and short, medium, and long video difficulty breakdowns in parts.',
  parts: Object.fromEntries(ROW_PARTS.map(([sec, , key, name]) => [key, { name, group: GROUP_NAME[sec] }])),
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const t = parseLtxTables(html).find((x) => /Table 1\b/i.test(x.caption) && /MM-CoT Benchmark/i.test(x.caption));
    if (!t) throw new Error('mm-cot-visual: Table 1 not found');

    const header = t.rows[0] ?? [];
    const keyMap = new Map(ROW_PARTS.map(([sec, lbl, key]) => [`${sec}|${lbl}`.toLowerCase(), key]));

    const rows: LeaderboardRow[] = [];
    for (let c = 1; c < header.length; c++) {
      const raw = (header[c] ?? '').trim();
      if (!raw || isRefRow(raw)) continue;
      let curSec = '';
      let overall: number | undefined;
      const metrics: Record<string, number> = {};
      for (const r of t.rows.slice(1)) {
        const lbl = (r[0] ?? '').trim();
        if (!lbl) continue;
        if (lbl in GROUP_NAME) {
          curSec = lbl;
          continue;
        }
        const v = firstNum(r[c]);
        if (v === undefined) continue;
        if (/^Overall$/i.test(lbl)) {
          overall = round(v, 2);
        } else {
          const k = keyMap.get(`${curSec}|${lbl}`.toLowerCase());
          if (k) metrics[k] = round(v, 2);
        }
      }
      if (overall === undefined) continue;
      rows.push({
        model: guardSnapshot(MODEL_MAP[raw] ?? raw),
        score: overall,
        metrics,
      });
    }
    if (rows.length < 12) throw new Error(`mm-cot-visual: expected >=12 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
