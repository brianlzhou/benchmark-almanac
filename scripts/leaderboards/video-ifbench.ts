import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { cleanCell, parseHtmlTables, firstNum, guardSnapshot, isRefRow } from '../lib/boards/np-r1-tables.ts';

const REPO = 'https://github.com/Alexios-hub/Video-IFBench';
const FEED = 'https://raw.githubusercontent.com/Alexios-hub/Video-IFBench/main/README.md';

export default {
  benchmark: 'video-ifbench',
  static: 'paper',
  url: REPO,
  feed: FEED,
  terms: 'Evaluation scores reported in the official Video-IFBench repository README (arXiv:2608.25529).',
  headline: 'Overall temporal constraint satisfaction rate (Overall TCSR, %) across Single, Multi, Selection, and Nested video instruction-following tasks from the official Video-IFBench README, with Overall TISR in stats.',
  parts: {
    singleTcsr: 'Single TCSR',
    multiTcsr: 'Multi TCSR',
    selectionTcsr: 'Selection TCSR',
    nestedTcsr: 'Nested TCSR',
  },
  stats: {
    singleTisr: { name: 'Single Task Instruction Satisfaction Rate (TISR)', unit: '%', better: 'higher' },
    multiTisr: { name: 'Multi Task Instruction Satisfaction Rate (TISR)', unit: '%', better: 'higher' },
    selectionTisr: { name: 'Selection Task Instruction Satisfaction Rate (TISR)', unit: '%', better: 'higher' },
    nestedTisr: { name: 'Nested Task Instruction Satisfaction Rate (TISR)', unit: '%', better: 'higher' },
    overallTisr: { name: 'Overall Task Instruction Satisfaction Rate (TISR)', unit: '%', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const md = await fetchText(FEED);
    const tables = parseHtmlTables(md);
    const t = tables.find(
      (g) => g.length >= 25 && /^Model$/i.test(g[0]?.[0] ?? '') && /^TCSR$/i.test(g[1]?.[0] ?? '') && /^TISR$/i.test(g[1]?.[1] ?? ''),
    );
    if (!t) throw new Error('video-ifbench: HTML results table not found');
    const rows: LeaderboardRow[] = [];
    let open: boolean | undefined;
    for (const r of t.slice(2)) {
      // A new section ends the previous mark, even if the new heading says nothing about weights.
      if (r[0]?.trim() && r.slice(1).every((v) => !v?.trim())) {
        const heading = r[0].trim();
        if (/^Open-source Models \((?:Instruct|Thinking)\)$/i.test(heading)) open = true;
        else if (/^Proprietary Models$/i.test(heading)) open = false;
        else open = undefined;
        continue;
      }
      if (r.length < 11) continue;
      const model = guardSnapshot(r[0] ?? '');
      if (!model || isRefRow(model)) continue;
      const tcsr = firstNum(r[9]);
      if (tcsr === undefined) continue;
      const metrics: Record<string, number> = {};
      const s = firstNum(r[1]); if (s !== undefined) metrics.singleTcsr = s;
      const m = firstNum(r[3]); if (m !== undefined) metrics.multiTcsr = m;
      const sel = firstNum(r[5]); if (sel !== undefined) metrics.selectionTcsr = sel;
      const n = firstNum(r[7]); if (n !== undefined) metrics.nestedTcsr = n;
      for (const [c, key] of [[2, 'singleTisr'], [4, 'multiTisr'], [6, 'selectionTisr'], [8, 'nestedTisr']] as const) {
        if (t[1]?.[c - 1] !== 'TISR') continue;
        const v = firstNum(r[c]);
        if (v !== undefined) metrics[key] = v;
      }
      const tisr = firstNum(r[10]); if (tisr !== undefined) metrics.overallTisr = tisr;
      rows.push({ model, ...(open !== undefined ? { open } : {}), score: tcsr, metrics });
    }
    if (rows.length < 25) throw new Error(`video-ifbench: expected >=25 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
