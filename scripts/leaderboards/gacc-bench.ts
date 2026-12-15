import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { cleanCell, parseHtmlTables, firstNum, guardSnapshot, isRefRow } from '../lib/boards/np-r1-tables.ts';

const REPO = 'https://github.com/weiting24/GACC-Bench';
const FEED = 'https://raw.githubusercontent.com/weiting24/GACC-Bench/main/README.md';

const PARTS: [string, string, number][] = [
  ['longBenchV2', 'LongBench-v2', 1],
  ['helmet', 'HELMET', 2],
  ['lEval', 'L-Eval', 3],
  ['loong', 'Loong', 4],
  ['meetingBank', 'MeetingBank', 5],
  ['longCodeBench', 'LongCodeBench', 6],
  ['sweAgent', 'SWE-agent (SWE-Bench Verified)', 7],
];

export default {
  benchmark: 'gacc-bench',
  static: 'paper',
  url: REPO,
  feed: FEED,
  terms: 'Evaluation scores reported in the official GACC-Bench repository README (arXiv:2610.21893).',
  headline: 'Overall Macro context-compression accuracy (%) across seven long-context benchmarks from the official GACC-Bench README, with Overall Micro accuracy in stats.',
  parts: Object.fromEntries(PARTS.map(([k, label]) => [k, label])),
  stats: {
    micro: { name: 'Overall Micro accuracy', unit: '%', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const md = await fetchText(FEED);
    const tables = parseHtmlTables(md);
    const t = tables.find(
      (g) => g.length >= 8 && /^Compressor$/i.test(g[0]?.[0] ?? '') && /LongBench-v2/i.test(g[1]?.[0] ?? ''),
    );
    if (!t) throw new Error('gacc-bench: main results table not found');
    const rows: LeaderboardRow[] = [];
    for (const r of t.slice(2)) {
      if (r.length < 10) continue;
      const model = guardSnapshot(r[0] ?? '');
      if (!model || isRefRow(model)) continue;
      const macro = firstNum(r[8]);
      if (macro === undefined) continue;
      const metrics: Record<string, number> = {};
      for (const [k, , col] of PARTS) {
        const v = firstNum(r[col]);
        if (v !== undefined) metrics[k] = v;
      }
      const micro = firstNum(r[9]); if (micro !== undefined) metrics.micro = micro;
      rows.push({ model, score: macro, metrics });
    }
    if (rows.length < 8) throw new Error(`gacc-bench: expected >=8 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
