import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { cleanCell, parseMdTables, firstNum, guardSnapshot, isRefRow } from '../lib/boards/np-r1-tables.ts';

const REPO = 'https://github.com/PicoTrex/BLINK-Twice';
const FEED = 'https://raw.githubusercontent.com/PicoTrex/BLINK-Twice/main/README.md';
const pct = (v: number) => Math.round(v * 1000) / 10;

export default {
  benchmark: 'blink-twice',
  static: 'paper',
  url: REPO,
  feed: FEED,
  terms: 'Evaluation scores reported in the official BLINK-Twice repository README (arXiv:2510.09361).',
  headline: 'Image-pair joint accuracy (I-Acc, %) on BLINK-Twice natural adversarial visual pairs from the official repository README, with Q-Acc, Yes-Acc, No-Acc, and CoT Score in stats.',
  stats: {
    qAcc: { name: 'Question accuracy (Q-Acc)', unit: '%', better: 'higher' },
    yesAcc: { name: 'Yes-pair accuracy (Yes-Acc)', unit: '%', better: 'higher' },
    noAcc: { name: 'No-pair accuracy (No-Acc)', unit: '%', better: 'higher' },
    cotScore: { name: 'CoT Score', unit: '%', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const md = await fetchText(FEED);
    const tables = parseMdTables(md);
    const t = tables.find(
      (g) => g.length >= 6 && /^Model$/i.test(cleanCell(g[0]?.[0] ?? '')) && /^Q-Acc$/i.test(cleanCell(g[0]?.[3] ?? '')) && /^I-Acc$/i.test(cleanCell(g[0]?.[4] ?? '')),
    );
    if (!t) throw new Error('blink-twice: results table not found');
    const rows: LeaderboardRow[] = [];
    for (const r of t.slice(1)) {
      const model = guardSnapshot(r[0] ?? '');
      if (!model || isRefRow(model)) continue;
      const iAcc = firstNum(r[4]);
      if (iAcc === undefined) continue;
      const metrics: Record<string, number> = {};
      const no = firstNum(r[1]); if (no !== undefined) metrics.noAcc = pct(no);
      const yes = firstNum(r[2]); if (yes !== undefined) metrics.yesAcc = pct(yes);
      const q = firstNum(r[3]); if (q !== undefined) metrics.qAcc = pct(q);
      const cot = firstNum(r[5]); if (cot !== undefined) metrics.cotScore = pct(cot);
      rows.push({ model, score: pct(iAcc), metrics });
    }
    if (rows.length < 6) throw new Error(`blink-twice: expected >=6 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
