// The source reports no overall score. The headline is the plain mean of the 3 parts, computed by this importer.
// HypoSpace evaluates set-valued hypothesis generation across Causal Inference (Table 1), 3D Understanding (Table 2) and DNA Interaction (Table 3).
// Each domain score is the mean Recovery Rate (RR, %) across its three difficulty levels. Table 9 supplies exact model snapshots and Table 8 supplies total tokens.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperHtml } from '../lib/boards/arxiv-throttled.ts';
import { checked, flatPaperTables, grid } from '../lib/boards/arxiv-span-tables.ts';
import { num } from '../lib/html.ts';

const FEED = 'https://arxiv.org/html/2510.15614';
const r2 = (v: number) => Math.round(v * 100) / 100;
const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, '');

const board: Leaderboard = {
  benchmark: 'hypospace',
  static: 'paper',
  url: 'https://arxiv.org/abs/2510.15614',
  feed: FEED,
  terms: 'Published by the authors on arXiv at https://arxiv.org/abs/2510.15614 with robots.txt allowing HTML access.',
  headline: 'The paper reports Causal Inference (Table 1), 3D Understanding (Table 2) and DNA Interaction (Table 3) separately without a combined average, so this is the plain mean of Recovery Rate (RR) across all three domains and difficulty levels.',
  parts: {
    causalRR: { name: 'Causal Inference RR', unit: '%', better: 'higher' },
    voxel3dRR: { name: '3D Understanding RR', unit: '%', better: 'higher' },
    dnaRR: { name: 'DNA Interaction RR', unit: '%', better: 'higher' },
  },
  stats: {
    totalCost: { name: 'Total cost across suite', unit: 'usd', better: 'lower', note: 'Table 8 reports the full suite cost in USD.' },
    avgVR: { name: 'Mean validity rate', unit: '%', better: 'higher' },
    avgNR: { name: 'Mean novelty rate', unit: '%', better: 'higher' },
    totalTokens: { name: 'Total tokens across suite', unit: 'tokens', better: 'lower' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const ts = flatPaperTables(await paperHtml(FEED)).map(grid);
    const tCausal = ts.find((g) => g[1]?.[0] === 'Difficulty' && g.some((r) => r[0]?.includes('nodes=4')));
    const t3d = ts.find((g) => g[1]?.[0] === 'Difficulty' && g.some((r) => r[0]?.includes('tp=1')));
    const tDna = ts.find((g) => g[1]?.[0] === 'Difficulty' && g.some((r) => r[0]?.includes('basic')));
    const tSnap = ts.find((g) => g[0]?.[0] === 'Model' && g[0]?.[2] === 'Version/Snapshot');
    const tCost = ts.find((g) => g[0]?.[0] === 'Model' && g[0]?.[1] === 'Total Cost ($)');
    if (!tCausal || !t3d || !tDna) throw new Error('HypoSpace Tables 1, 2 or 3 not found');

    const snapMap = new Map<string, string>();
    if (tSnap) {
      for (const r of tSnap.slice(1)) {
        const m = (r[0] ?? '').trim();
        const v = (r[2] ?? '').trim();
        if (m && /^\d{4}-\d{2}-\d{2}$/.test(v)) snapMap.set(norm(m), `${m} ${v}`);
      }
    }

    const tokMap = new Map<string, number>();
    if (tCost) {
      for (const r of tCost.slice(1)) {
        const m = (r[0] ?? '').trim();
        const t = num(r[2]);
        if (m && t !== undefined) tokMap.set(norm(m), Math.round(t));
      }
    }

    const domainStats = (t: string[][]) => {
      const headers = t[1].slice(2);
      const res = new Map<string, { name: string; vr: number[]; nr: number[]; rr: number[] }>();
      headers.forEach((h) => res.set(norm(h), { name: h.trim(), vr: [], nr: [], rr: [] }));
      for (const r of t.slice(2)) {
        const met = (r[1] ?? '').trim();
        if (!['VR', 'NR', 'RR'].includes(met)) continue;
        headers.forEach((h, i) => {
          const v = num(r[i + 2]);
          if (v !== undefined) {
            const rec = res.get(norm(h))!;
            if (met === 'VR') rec.vr.push(v);
            else if (met === 'NR') rec.nr.push(v);
            else rec.rr.push(v);
          }
        });
      }
      return res;
    };

    const dC = domainStats(tCausal);
    const d3 = domainStats(t3d);
    const dD = domainStats(tDna);
    const mean = (xs: number[]) => xs.reduce((a, b) => a + b, 0) / xs.length;

    const rows: LeaderboardRow[] = [];
    for (const [k, rc] of dC) {
      const r3 = d3.get(k);
      const rd = dD.get(k);
      if (!r3 || !rd || rc.rr.length !== 3 || r3.rr.length !== 3 || rd.rr.length !== 3) continue;
      const causalRR = r2(mean(rc.rr));
      const voxel3dRR = r2(mean(r3.rr));
      const dnaRR = r2(mean(rd.rr));
      const avgVR = r2(mean([...rc.vr, ...r3.vr, ...rd.vr]));
      const avgNR = r2(mean([...rc.nr, ...r3.nr, ...rd.nr]));
      const model = snapMap.get(k) ?? rc.name;
      const metrics: Record<string, number> = { causalRR, voxel3dRR, dnaRR, avgVR, avgNR };
      // Exact Table 9 names, with the shorter Llama label supplied in Table 8.
      const costKey = rc.name === 'LLaMa-3.3-70b-Instruct' ? 'llama-3.3-70b' : rc.name.toLowerCase();
      const costs = tCost?.slice(1).filter(row => row[0] === costKey);
      if (costs?.length !== 1 || !/^\d+\.\d+$/.test(costs[0][1])) throw new Error('Missing suite cost for ' + rc.name);
      metrics.totalCost = Number(costs[0][1]);
      const tot = tokMap.get(k) ?? tokMap.get(k.replace(/instruct$/, ''));
      if (tot !== undefined) metrics.totalTokens = tot;
      rows.push({
        model,
        score: r2((causalRR + voxel3dRR + dnaRR) / 3),
        metrics,
      });
    }
    return checked(rows, 7);
  },
};

export default board;
