import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperHtml } from '../lib/boards/arxiv-throttled.ts';
import { num, tables } from '../lib/html.ts';

const FEED = 'https://arxiv.org/html/2606.01057';

const r1 = (v: number) => Math.round(v * 10) / 10;

const board: Leaderboard = {
  benchmark: '3dcodebench',
  static: 'paper',
  url: 'https://arxiv.org/abs/2606.01057',
  feed: `${FEED} (main benchmark table)`,
  terms: 'arXiv HTML rendering of the 3DCodeBench paper, published by the authors on arXiv.',
  headline: 'Single-turn code executability rate (%) from the main evaluation table, joined with multi-turn executability and quality, Elo, latency and cost metrics.',
  stats: {
    multiTurnExec: { name: 'Multi-turn executability', unit: '%', better: 'higher' },
    elo: { name: 'Pairwise Elo rating', unit: 'elo', better: 'higher' },
    siglip2: { name: 'SigLIP-2 similarity', unit: 'score', better: 'higher' },
    dinov3: { name: 'DINOv3 similarity', unit: 'score', better: 'higher' },
    chamfer: { name: 'Chamfer distance', unit: 'score', better: 'lower' },
    uni3d: { name: 'Uni3D 3D similarity', unit: 'score', better: 'higher' },
    uni3dCross: { name: 'Uni3D text-image to 3D similarity', unit: 'score', better: 'higher' },
    latencySeconds: { name: 'Generation time', unit: 'seconds', better: 'lower' },
    tokensPerSecond: { name: 'Throughput', unit: 'tokens/s', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await paperHtml(FEED);
    const allTables = tables(html);

    // Main table with Exec., SigLIP-2, DINOv3, Chamfer, Uni3D, Uni3D t/i-3D, ELO, Tok., Time (s), Tok/s, Cost ($)
    const main = allTables.find(
      (t) =>
        t.length >= 10 &&
        t.some((r) => r.some((c) => c.text.includes('SigLIP-2')) && r.some((c) => c.text.includes('Cost ($)')))
    );
    if (!main) throw new Error('Main 3DCodeBench table with Cost ($) not found');

    // Multi-turn table (Model | Single-turn | Multi-turn | ...)
    const mt = allTables.find(
      (t) =>
        t.length >= 10 &&
        t.some((r) => r.some((c) => c.text === 'Single-turn') && r.some((c) => c.text === 'Multi-turn'))
    );
    const mtMap = new Map<string, number>();
    if (mt) {
      for (const r of mt) {
        const m = r[0]?.text.trim();
        const v = num(r[2]?.text);
        if (m && m !== 'Model' && m !== 'Aggregate' && v !== undefined && v <= 1.001) {
          mtMap.set(m.toLowerCase(), r1(v * 100));
        }
      }
    }

    const headIdx = main.findIndex((r) => r[0]?.text.trim() === 'Model');
    if (headIdx < 0) throw new Error('Model header row missing in 3DCodeBench table');

    const rows: LeaderboardRow[] = [];
    for (const r of main.slice(headIdx + 1)) {
      const model = r[0]?.text.trim();
      if (!model || /^average|aggregate$/i.test(model)) continue;
      const exec = num(r[1]?.text);
      if (exec === undefined) continue;

      const score = r1(exec <= 1.001 ? exec * 100 : exec);
      const metrics: Record<string, number> = {};
      const siglip2 = num(r[2]?.text);
      const dinov3 = num(r[3]?.text);
      const chamfer = num(r[4]?.text);
      const uni3d = num(r[5]?.text);
      const uni3dCross = num(r[6]?.text);
      const elo = num(r[7]?.text);
      const tokens = num(r[8]?.text);
      const latencySeconds = num(r[9]?.text);
      const tokensPerSecond = num(r[10]?.text);
      const cost = num(r[11]?.text);

      if (siglip2 !== undefined) metrics.siglip2 = siglip2;
      if (dinov3 !== undefined) metrics.dinov3 = dinov3;
      if (chamfer !== undefined) metrics.chamfer = chamfer;
      if (uni3d !== undefined) metrics.uni3d = uni3d;
      if (uni3dCross !== undefined) metrics.uni3dCross = uni3dCross;
      if (elo !== undefined) metrics.elo = elo;
      if (latencySeconds !== undefined) metrics.latencySeconds = latencySeconds;
      if (tokensPerSecond !== undefined) metrics.tokensPerSecond = tokensPerSecond;

      const mtVal = mtMap.get(model.toLowerCase());
      if (mtVal !== undefined) metrics.multiTurnExec = mtVal;

      rows.push({
        model,
        score,
        ...(cost !== undefined && cost > 0 ? { cost } : {}),
        ...(tokens !== undefined && tokens > 0 ? { tokens } : {}),
        metrics,
      });
    }
    return rows;
  },
};

export default board;
