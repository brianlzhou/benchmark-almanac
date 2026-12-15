// Language Confusion Benchmark evaluates whether multilingual LLMs respond in the intended language across 15 languages in monolingual and cross-lingual settings.
// Reads Table 3 (Line-level Pass Rate, LPR %) from the arXiv HTML paper, reporting the unweighted mean of Monolingual and Cross-lingual LPR averages.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperHtml, PAPER_TERMS } from '../lib/boards/arxiv-throttled.ts';
import { paperTables, grid, checked } from '../lib/boards/arxiv-span-tables.ts';
import { num } from '../lib/html.ts';

const FEED = 'https://arxiv.org/html/2406.20052';
const r2 = (v: number) => Math.round(v * 100) / 100;

const board: Leaderboard = {
  benchmark: 'language-confusion-benchmark',
  url: 'https://arxiv.org/abs/2406.20052',
  feed: FEED,
  static: 'paper',
  terms: PAPER_TERMS,
  headline: 'Plain unweighted mean of Monolingual and Cross-lingual Line-level Pass Rate (LPR %) across 15 languages from Table 3, with Word-level Pass Rate (WPR) from Table 4 in stats.',
  parts: {
    monolingualLpr: 'Monolingual LPR',
    crosslingualLpr: 'Cross-lingual LPR',
  },
  stats: {
    monolingualWpr: { name: 'Monolingual WPR (non-Latin)', unit: '%', better: 'higher' },
    crosslingualWpr: { name: 'Cross-lingual WPR (non-Latin)', unit: '%', better: 'higher' },
  },
  aliases: {
    'Llama 2 70B-I': 'llama-2-70b',
    'Llama 3 70B-I': 'llama-3-70b',
    'Llama 3.1 70B-I': 'llama-3-1-70b-instruct',
    'Mixtral 8x7B': 'mixtral-8x7b',
    'Command R': 'command-r-03-2024',
    'Command R+': 'command-r-plus',
    'Command R Refresh': 'c4ai-command-r-08-2024',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await paperHtml(FEED);
    const tables = paperTables(html).map(grid);
    const lprTable = tables.find(
      (t) => t[0]?.includes('Monolingual') && t[1]?.[1] === 'avg' && t.some((r) => r.includes('Cross-lingual')),
    );
    if (!lprTable) throw new Error('LCB Table 3 missing');
    const wprTable = tables.find(
      (t) => t[0]?.length === 3 && t[0]?.[1] === 'Monolingual' && t[0]?.[2] === 'Cross-lingual',
    );
    const wprMap = new Map<string, { mono?: number; cross?: number }>();
    if (wprTable) {
      for (const r of wprTable.slice(1)) {
        const m = (r[0] ?? '').trim();
        if (m) wprMap.set(m, { mono: num(r[1]), cross: num(r[2]) });
      }
    }
    const crossIdx = lprTable.findIndex((r) => r.some((c) => /^Cross-lingual$/i.test(c?.trim() ?? '')));
    if (crossIdx < 0) throw new Error('LCB Cross-lingual section missing');
    const monoMap = new Map<string, number>();
    for (const r of lprTable.slice(2, crossIdx)) {
      const m = (r[0] ?? '').trim();
      const v = num(r[1]);
      if (m && v !== undefined) monoMap.set(m, v);
    }
    const rows: LeaderboardRow[] = [];
    for (const r of lprTable.slice(crossIdx + 2)) {
      const model = (r[0] ?? '').trim();
      const cross = num(r[1]);
      const mono = monoMap.get(model);
      if (!model || cross === undefined || mono === undefined) continue;
      const metrics: Record<string, number> = {
        monolingualLpr: mono,
        crosslingualLpr: cross,
      };
      const wpr = wprMap.get(model);
      if (wpr?.mono !== undefined) metrics.monolingualWpr = wpr.mono;
      if (wpr?.cross !== undefined) metrics.crosslingualWpr = wpr.cross;
      rows.push({
        model,
        score: r2((mono + cross) / 2),
        metrics,
      });
    }
    return checked(rows, 12);
  },
};

export default board;
