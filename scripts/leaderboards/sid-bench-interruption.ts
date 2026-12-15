import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { cleanCell, parseMdTables, firstNum, guardSnapshot, isRefRow } from '../lib/boards/np-r1-tables.ts';

const REPO = 'https://github.com/xkx-hub/SID-bench';
const FEED = 'https://raw.githubusercontent.com/xkx-hub/SID-bench/main/README.md';

export default {
  benchmark: 'sid-bench-interruption',
  static: 'paper',
  url: REPO,
  feed: FEED,
  terms: 'Evaluation scores reported in the official SID-bench repository README (arXiv:2603.24144).',
  headline: 'Average False Interruption Rate (Average FIR, %, lower is better) across English, Chinese, and Noise/Silence speech interruption tasks from the official SID-bench README, with Average APT and Interruption Response Latency (IRL) in stats.',
  stats: {
    avgApt: { name: 'Average Penalty Time (APT)', note: 'Mean time penalty over outcomes, including missed and false interruptions.', unit: 'seconds', better: 'lower' },
    enApt: { name: 'English APT', unit: 'seconds', better: 'lower' },
    zhApt: { name: 'Chinese APT', unit: 'seconds', better: 'lower' },
    noiseApt: { name: 'Noise/Silence APT', unit: 'seconds', better: 'lower' },
    avgIrlSec: { name: 'Average Interruption Response Latency (IRL)', unit: 'seconds', better: 'lower' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const md = await fetchText(FEED);
    const tables = parseMdTables(md);
    const t = tables.find(
      (g) => g.length >= 5 && /^Model$/i.test(cleanCell(g[0]?.[0] ?? '')) && /Average APT/i.test(cleanCell(g[0]?.[4] ?? '')) && /Average FIR/i.test(cleanCell(g[0]?.[5] ?? '')),
    );
    if (!t) throw new Error('sid-bench-interruption: results table not found');
    const rows: LeaderboardRow[] = [];
    for (const r of t.slice(1)) {
      const model = guardSnapshot(cleanCell(r[0] ?? '').replace(/\s*\(Ours\)\s*$/i, ''));
      if (!model || isRefRow(model)) continue;
      const fir = firstNum(r[5]);
      if (fir === undefined) continue;
      const metrics: Record<string, number> = {};
      const en = firstNum(r[1]); if (en !== undefined) metrics.enApt = en;
      const zh = firstNum(r[2]); if (zh !== undefined) metrics.zhApt = zh;
      const ns = firstNum(r[3]); if (ns !== undefined) metrics.noiseApt = ns;
      const apt = firstNum(r[4]); if (apt !== undefined) metrics.avgApt = apt;
      const irl = firstNum(r[6]); if (irl !== undefined) metrics.avgIrlSec = irl;
      rows.push({ model, score: Math.round(fir * 1000) / 10, metrics });
    }
    if (rows.length !== 5) throw new Error(`sid-bench-interruption: expected 5 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
