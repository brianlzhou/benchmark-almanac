import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { cleanCell, parseHtmlTables, firstNum, guardSnapshot, isRefRow } from '../lib/boards/np-r1-tables.ts';

const SITE = 'https://vfig-proj.github.io/';

export default {
  benchmark: 'vfig',
  static: 'paper',
  url: SITE,
  feed: SITE,
  terms: 'Evaluation scores reported on the official VFig project page (arXiv:2603.24575).',
  headline: 'VLM-Judge score (0 to 1, higher is better) on VFIG-Bench scientific vector figure generation from the official VFig project page, with SSIM, LPIPS, VisualSim, Clean, and Render in stats.',
  stats: {
    ssim: { name: 'SSIM (VFIG-Bench)', unit: 'score', better: 'higher' },
    lpips: { name: 'LPIPS (VFIG-Bench)', unit: 'score', better: 'lower' },
    visualSim: { name: 'VisualSim (VFIG-Bench)', unit: 'score', better: 'higher' },
    clean: { name: 'Cleanliness (VFIG-Bench)', unit: 'score', better: 'higher' },
    render: { name: 'Render rate (VFIG-Bench)', unit: 'score', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchText(SITE);
    const tables = parseHtmlTables(html);
    const t = tables.find(
      (g) => g.length >= 8 && /^Model$/i.test(g[0]?.[0] ?? '') && /VFIG-Bench/i.test(g[0]?.[1] ?? ''),
    );
    if (!t) throw new Error('vfig: main results table not found');
    const rows: LeaderboardRow[] = [];
    for (const r of t.slice(2)) {
      if (r.length < 7) continue;
      const model = guardSnapshot(cleanCell(r[0] ?? '').replace(/^Ours\b/i, 'VFig'));
      if (!model || isRefRow(model)) continue;
      const judge = firstNum(r[4]);
      if (judge === undefined) continue;
      const metrics: Record<string, number> = {};
      const ssim = firstNum(r[1]); if (ssim !== undefined) metrics.ssim = ssim;
      const lpips = firstNum(r[2]); if (lpips !== undefined) metrics.lpips = lpips;
      const vsim = firstNum(r[3]); if (vsim !== undefined) metrics.visualSim = vsim;
      const clean = firstNum(r[5]); if (clean !== undefined) metrics.clean = clean;
      const rend = firstNum(r[6]); if (rend !== undefined) metrics.render = rend;
      rows.push({ model, score: judge, metrics });
    }
    if (rows.length < 6) throw new Error(`vfig: expected >=6 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
