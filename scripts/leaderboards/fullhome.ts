import type { Leaderboard, LeaderboardRow } from './types.ts';
import {
  fetchArxivHtml,
  parseLtxTables,
  firstNum,
  guardSnapshot,
  isRefRow,
  round,
} from '../lib/boards/pb2-ax9-tables.ts';

const ARXIV = '2605.18109';

export default {
  benchmark: 'fullhome',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from FullHome (arXiv:${ARXIV}, arXiv.org perpetual non-exclusive license) HTML Table 1.`,
  headline:
    'Unweighted mean Success Rate (%) across VirtualHome Goal, VirtualHome Process, BEHAVIOR Goal, and BEHAVIOR Process splits from Table 1, with TaskGround reported as an agent system harness and Naive direct prompting as bare model runs.',
  harnesses: 'system',
  parts: {
    vhGoal: { name: 'VirtualHome Goal SR', group: 'VirtualHome' },
    vhProcess: { name: 'VirtualHome Process SR', group: 'VirtualHome' },
    behaviorGoal: { name: 'BEHAVIOR Goal SR', group: 'BEHAVIOR' },
    behaviorProcess: { name: 'BEHAVIOR Process SR', group: 'BEHAVIOR' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const tables = parseLtxTables(html);
    const t1 = tables.find(
      (x) => /Table 1\b/i.test(x.caption) && /Main results on FullHome/i.test(x.caption),
    );
    if (!t1) throw new Error('fullhome: Table 1 not found');

    const rows: LeaderboardRow[] = [];
    let currentModel = '';

    for (const r of t1.rows.slice(2)) {
      const mCell = (r[0] ?? '').trim();
      const method = (r[1] ?? '').trim();
      if (/Proprietary|Open-weight/i.test(mCell)) continue;
      if (mCell) currentModel = mCell;
      if (!currentModel || !method || isRefRow(currentModel)) continue;

      const vg = firstNum(r[2]);
      const vp = firstNum(r[3]);
      const bg = firstNum(r[4]);
      const bp = firstNum(r[5]);
      if (vg === undefined || vp === undefined || bg === undefined || bp === undefined) continue;

      // arXiv v1 is dated 2026-05-18 (prior to DeepSeek-V4-Flash 0731), so DeepSeek-V4-Flash is unambiguous;
      // GPT-4o and Gemini-2.5-Flash are undated and stay guarded.
      const model = guardSnapshot(currentModel);
      const score = round((vg + vp + bg + bp) / 4, 2);
      const metrics = {
        vhGoal: round(vg, 2),
        vhProcess: round(vp, 2),
        behaviorGoal: round(bg, 2),
        behaviorProcess: round(bp, 2),
      };

      const row: LeaderboardRow = { model, score, metrics };
      if (/^TaskGround$/i.test(method)) row.harness = 'TaskGround';
      rows.push(row);
    }

    if (rows.length < 16) throw new Error(`fullhome: expected >=16 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
