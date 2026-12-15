import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText, parseHtmlTables, num, guardUndated } from '../lib/boards/np-cr-tables.ts';

const URL = 'https://AV-Reasoner.github.io';

export default {
  benchmark: 'cg-av-counting',
  static: 'paper',
  url: URL,
  feed: URL,
  terms: 'Static paper evaluation table published on the official AV-Reasoner / CG-AV-Counting project page (AV-Reasoner.github.io).',
  headline: 'Black-box long-video exact counting accuracy (%) on CG-AV-Counting from the official project page, with OBOA, MAE, RMSE, reference accuracy, and white-box clue metrics in stats.',
  aliases: {
    'SEED-1.5 VL': 'seed-1-5-vl',
    'GPT-4.1': 'gpt-4-1',
    'Qwen2.5-Omni-7B': 'qwen2-5-omni-7b',
    'Qwen2.5-VL-7B': 'qwen2-5-vl-7b',
    'InternVL3-8B': 'internvl3-8b',
  },
  stats: {
    longOboa: { name: 'Black-box long off-by-one accuracy', unit: '%', better: 'higher' },
    longMae: { name: 'Black-box long MAE', unit: 'score', better: 'lower' },
    longRmse: { name: 'Black-box long RMSE', unit: 'score', better: 'lower' },
    refAcc: { name: 'Black-box reference accuracy', unit: '%', better: 'higher' },
    whiteBoxWcs: { name: 'White-box clue score (WCS)', unit: '%', better: 'higher' },
    whiteBoxIfa: { name: 'White-box instruction following (IFA)', unit: '%', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchText(URL);
    const tbl = parseHtmlTables(html).find((t) => /Black-box Evaluation/i.test(t[0]?.join(' ') ?? ''));
    if (!tbl) throw new Error('cg-av-counting: leaderboard table not found');
    const rows: LeaderboardRow[] = [];
    for (const r of tbl.slice(2)) {
      const raw = (r[0] ?? '').replace(/\s*\(Ours\)/gi, '').trim();
      if (!raw || /human/i.test(raw)) continue;
      const acc = num(r[2]);
      if (acc === undefined) continue;
      const metrics: Record<string, number> = {};
      const oboa = num(r[3]); if (oboa !== undefined) metrics.longOboa = oboa;
      const mae = num(r[4]); if (mae !== undefined) metrics.longMae = mae;
      const rmse = num(r[5]); if (rmse !== undefined) metrics.longRmse = rmse;
      const refAcc = num(r[6]); if (refAcc !== undefined) metrics.refAcc = refAcc;
      const wcs = num(r[10]); if (wcs !== undefined) metrics.whiteBoxWcs = wcs;
      const ifa = num(r[11]); if (ifa !== undefined) metrics.whiteBoxIfa = ifa;
      const mod = (r[1] ?? '').trim();
      rows.push({
        model: guardUndated(raw),
        ...(mod ? { setting: mod } : {}),
        score: acc,
        metrics,
      });
    }
    if (rows.length < 10) throw new Error(`cg-av-counting: expected >=10 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
