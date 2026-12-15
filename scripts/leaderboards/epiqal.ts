import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { cleanCell, parseMdTables, firstNum, guardSnapshot, isRefRow } from '../lib/boards/np-r1-tables.ts';

const REPO = 'https://github.com/myweiii/EpiQAL';
const FEED = 'https://raw.githubusercontent.com/myweiii/EpiQAL/main/README.md';
const pct = (v: number) => Math.round(v * 1000) / 10;

function pairNums(cell: string | undefined): [number, number] | undefined {
  if (!cell) return undefined;
  const parts = cleanCell(cell).split('|');
  if (parts.length < 2) return undefined;
  const a = firstNum(parts[0]);
  const b = firstNum(parts[1]);
  return a !== undefined && b !== undefined ? [a, b] : undefined;
}

export default {
  benchmark: 'epiqal',
  static: 'paper',
  url: REPO,
  feed: FEED,
  terms: 'Evaluation scores reported in the official EpiQAL repository README (arXiv:2601.03471).',
  headline: 'Plain unweighted mean zero-shot CoT exact match accuracy (%) across EpiQAL-A, EpiQAL-B, and EpiQAL-C from the official EpiQAL README, with per-subset CoT EM in parts and mean CoT F1 in stats.',
  parts: {
    epiqalA: 'EpiQAL-A (CoT EM)',
    epiqalB: 'EpiQAL-B (CoT EM)',
    epiqalC: 'EpiQAL-C (CoT EM)',
  },
  stats: {
    cotF1: { name: 'Mean CoT F1', unit: '%', better: 'higher' },
    noCotEm: { name: 'Mean w/o CoT EM', unit: '%', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const md = await fetchText(FEED);
    const tables = parseMdTables(md);
    const t = tables.find(
      (g) => g.length >= 12 && /^Model$/i.test(cleanCell(g[0]?.[0] ?? '')) && /EpiQAL-A\s*\(CoT\)/i.test(cleanCell(g[0]?.[2] ?? '')),
    );
    if (!t) throw new Error('epiqal: Main Results table not found');
    const rows: LeaderboardRow[] = [];
    for (const r of t.slice(1)) {
      const model = guardSnapshot(r[0] ?? '');
      if (!model || isRefRow(model)) continue;
      const a0 = pairNums(r[1]);
      const a1 = pairNums(r[2]);
      const b0 = pairNums(r[3]);
      const b1 = pairNums(r[4]);
      const c0 = pairNums(r[5]);
      const c1 = pairNums(r[6]);
      if (!a1 || !b1 || !c1) continue;
      const meanEm = Math.round(((a1[0] + b1[0] + c1[0]) / 3) * 1000) / 10;
      const meanF1 = Math.round(((a1[1] + b1[1] + c1[1]) / 3) * 1000) / 10;
      const metrics: Record<string, number> = {
        epiqalA: pct(a1[0]),
        epiqalB: pct(b1[0]),
        epiqalC: pct(c1[0]),
        cotF1: meanF1,
      };
      if (a0 && b0 && c0) {
        metrics.noCotEm = Math.round(((a0[0] + b0[0] + c0[0]) / 3) * 1000) / 10;
      }
      rows.push({ model, score: meanEm, metrics });
    }
    if (rows.length < 12) throw new Error(`epiqal: expected >=12 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
