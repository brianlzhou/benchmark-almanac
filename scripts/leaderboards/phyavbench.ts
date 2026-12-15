import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, parseLtxTables, firstNum, guardSnapshot, isRefRow, round } from '../lib/boards/np-ax7-tables.ts';

const ARXIV = '2512.23994';

const MODEL_MAP: Record<string, string> = {
  'Seedance 1.5 Pro': 'Seedance v1.5 Pro',
};

export default {
  benchmark: 'phyavbench',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from PhyAVBench (arXiv:${ARXIV}, arXiv.org perpetual non-exclusive license) HTML Table 2.`,
  headline: 'PhyAVBench Contrastive Physical Response Score (CPRS, higher is better) for the primary Text-to-Audio-Video (T2AV) track from Table 2, with AV quality, semantic consistency, and AV synchronization metrics in stats.',
  stats: {
    fvd: { name: 'FVD', unit: 'score', better: 'lower' },
    kvd: { name: 'KVD', unit: 'score', better: 'lower' },
    fad: { name: 'FAD', unit: 'score', better: 'lower' },
    tvIb: { name: 'TV-IB', unit: 'score', better: 'higher' },
    taIb: { name: 'TA-IB', unit: 'score', better: 'higher' },
    clip: { name: 'CLIP', unit: 'score', better: 'higher' },
    clap: { name: 'CLAP', unit: 'score', better: 'higher' },
    avIb: { name: 'AV-IB', unit: 'score', better: 'higher' },
    deSync: { name: 'DeSync', unit: 'score', better: 'lower' },
    avh: { name: 'AVH', unit: 'score', better: 'higher' },
    javis: { name: 'Javis', unit: 'score', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const t = parseLtxTables(html).find((x) => /Table 2\b/i.test(x.caption) && /Quantitative evaluation on PhyAVBench/i.test(x.caption));
    if (!t) throw new Error('phyavbench: Table 2 not found');

    const rows: LeaderboardRow[] = [];
    let inT2av = false;
    for (const r of t.rows.slice(2)) {
      const raw = (r[0] ?? '').trim();
      if (!raw) continue;
      if (/Text-to-Audio-Video/i.test(raw)) { inT2av = true; continue; }
      if (/Image-to-Audio-Video|Video-to-Audio/i.test(raw)) break;
      if (!inT2av || isRefRow(raw) || /^Commercial/i.test(raw)) continue;
      const cprs = firstNum(r[12]);
      if (cprs === undefined) continue;
      const metrics: Record<string, number> = {};
      const keys = ['fvd', 'kvd', 'fad', 'tvIb', 'taIb', 'clip', 'clap', 'avIb', 'deSync', 'avh', 'javis'] as const;
      for (let i = 0; i < keys.length; i++) {
        const v = firstNum(r[1 + i]);
        if (v !== undefined) metrics[keys[i]] = round(v, 4);
      }
      rows.push({
        model: guardSnapshot(MODEL_MAP[raw] ?? raw),
        score: round(cprs, 4),
        metrics,
      });
    }
    if (rows.length !== 9) throw new Error(`phyavbench: expected 9 T2AV rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
