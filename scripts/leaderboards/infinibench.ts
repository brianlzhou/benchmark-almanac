// InfiniBench (University of Pittsburgh, CVPR 2026 Oral, arXiv:2511.18200): infinite benchmarking for visual
// spatial reasoning with customizable scene complexity across measurement, perspective-taking, and spatiotemporal
// tracking tasks. Parses Table 5 (scores across Low, Medium, and High irrelevant object complexity) from arXiv HTML.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { PAPER_TERMS, numberCell, paperHtml } from '../lib/boards/arxiv-throttled.ts';
import { checked, grid, paperTables } from '../lib/boards/arxiv-span-tables.ts';

const FEED = 'https://arxiv.org/html/2511.18200';
const r2 = (v: number) => Math.round(v * 100) / 100;

const board: Leaderboard = {
  benchmark: 'infinibench',
  static: 'paper',
  url: 'https://arxiv.org/abs/2511.18200',
  feed: `${FEED} (Table 5)`,
  terms: PAPER_TERMS,
  headline: 'Table 5 reports measurement, perspective-taking, and spatiotemporal accuracy across three clutter levels without a combined overall column, so this is the plain mean of all nine task-by-complexity scores.',
  aliases: {
    GPT5: 'gpt-5',
    'LLaVA-Video-7B': 'llava-video-7b-qwen2',
    'InternVL3.5-8B': 'internvl3-5-8b',
  },
  parts: {
    measurement: { name: 'Measurement (mean)', group: 'Task', unit: '%', better: 'higher' },
    perspectiveTaking: { name: 'Perspective-taking (mean)', group: 'Task', unit: '%', better: 'higher' },
    spatiotemporal: { name: 'Spatiotemporal (mean)', group: 'Task', unit: '%', better: 'higher' },
    measurementLow: { name: 'Low clutter', group: 'Measurement', unit: '%', better: 'higher' },
    measurementMedium: { name: 'Medium clutter', group: 'Measurement', unit: '%', better: 'higher' },
    measurementHigh: { name: 'High clutter', group: 'Measurement', unit: '%', better: 'higher' },
    perspectiveLow: { name: 'Low clutter', group: 'Perspective-taking', unit: '%', better: 'higher' },
    perspectiveMedium: { name: 'Medium clutter', group: 'Perspective-taking', unit: '%', better: 'higher' },
    perspectiveHigh: { name: 'High clutter', group: 'Perspective-taking', unit: '%', better: 'higher' },
    spatiotemporalLow: { name: 'Low clutter', group: 'Spatiotemporal', unit: '%', better: 'higher' },
    spatiotemporalMedium: { name: 'Medium clutter', group: 'Spatiotemporal', unit: '%', better: 'higher' },
    spatiotemporalHigh: { name: 'High clutter', group: 'Spatiotemporal', unit: '%', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await paperHtml(FEED);
    const ts = paperTables(html).map(grid);
    const tbl = ts.find(
      (t) =>
        t.length >= 7 &&
        t[0]?.some((c) => /Measurement task/i.test(c)) &&
        t[0]?.some((c) => /Perspective-taking task/i.test(c)) &&
        t[0]?.some((c) => /Spatiotemporal task/i.test(c)),
    );
    if (!tbl) throw new Error('InfiniBench Table 5 not found');

    const rows: LeaderboardRow[] = [];
    for (const r of tbl.slice(2)) {
      const model = r[0]?.trim();
      if (!model || r.length < 10) continue;
      const mLow = numberCell(r[1]);
      const mMed = numberCell(r[2]);
      const mHigh = numberCell(r[3]);
      const pLow = numberCell(r[4]);
      const pMed = numberCell(r[5]);
      const pHigh = numberCell(r[6]);
      const sLow = numberCell(r[7]);
      const sMed = numberCell(r[8]);
      const sHigh = numberCell(r[9]);

      const measurement = r2((mLow + mMed + mHigh) / 3);
      const perspectiveTaking = r2((pLow + pMed + pHigh) / 3);
      const spatiotemporal = r2((sLow + sMed + sHigh) / 3);
      const score = r2((mLow + mMed + mHigh + pLow + pMed + pHigh + sLow + sMed + sHigh) / 9);

      rows.push({
        model,
        score,
        metrics: {
          measurement,
          perspectiveTaking,
          spatiotemporal,
          measurementLow: mLow,
          measurementMedium: mMed,
          measurementHigh: mHigh,
          perspectiveLow: pLow,
          perspectiveMedium: pMed,
          perspectiveHigh: pHigh,
          spatiotemporalLow: sLow,
          spatiotemporalMedium: sMed,
          spatiotemporalHigh: sHigh,
        },
      });
    }
    return checked(rows, 5);
  },
};

export default board;
