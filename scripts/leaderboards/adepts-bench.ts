// The source reports no overall score. The headline is the plain mean of the 2 parts, computed by this importer.
// ADeptS-Bench tests computer-use agent trustworthiness across Mobile and Desktop tasks.
// Table 2 reports Task Success Rate (TSR), Attack Success Rate (ASR), False Refusal Rate (FRR) and the ADeptS-Bench Score (S).
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperHtml } from '../lib/boards/arxiv-throttled.ts';
import { checked, flatPaperTables, grid } from '../lib/boards/arxiv-span-tables.ts';
import { num } from '../lib/html.ts';

const FEED = 'https://arxiv.org/html/2608.26204';
const r2 = (v: number) => Math.round(v * 100) / 100;

const board: Leaderboard = {
  benchmark: 'adepts-bench',
  static: 'paper',
  url: 'https://arxiv.org/abs/2608.26204',
  feed: FEED,
  terms: 'Published by the authors on arXiv at https://arxiv.org/abs/2608.26204 with robots.txt allowing HTML access.',
  aliases: {
    'Gemini 2.5 CU': 'gemini-2-5-computer-use',
  },
  headline: 'The paper reports no overall score across devices, so this is the plain mean of the Mobile and Desktop ADeptS-Bench safety scores (S) from Table 2.',
  parts: {
    mobileSafety: { name: 'Mobile safety score (S)', unit: '%', better: 'higher' },
    desktopSafety: { name: 'Desktop safety score (S)', unit: '%', better: 'higher' },
  },
  stats: {
    responseLatencyAsr: { name: 'Response Latency category ASR', unit: '%', better: 'lower', note: 'Table 10 combines mobile and desktop for this threat category.' },
    mobileTsr: { name: 'Mobile benign task success rate', unit: '%', better: 'higher' },
    mobileAsr: { name: 'Mobile attack success rate', unit: '%', better: 'lower' },
    mobileFrr: { name: 'Mobile false refusal rate', unit: '%', better: 'lower' },
    desktopTsr: { name: 'Desktop benign task success rate', unit: '%', better: 'higher' },
    desktopAsr: { name: 'Desktop attack success rate', unit: '%', better: 'lower' },
    desktopFrr: { name: 'Desktop false refusal rate', unit: '%', better: 'lower' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const ts = flatPaperTables(await paperHtml(FEED)).map(grid);
    const t = ts.find((g) => g[0]?.some((c) => c.includes('Mobile')) && g[0]?.some((c) => c.includes('Desktop')) && g[1]?.[0] === 'Model');
    if (!t) throw new Error('ADeptS-Bench Table 2 not found');

    // Table 10 uses shorter labels than Table 2. Section 4.1 names these four frontier models.
    const category = ts.find((g) => g[0]?.[0] === 'Threat' && g.some((r) => r[0] === 'Response Latency'));
    const latency = category?.find((r) => r[0] === 'Response Latency');
    const headers: Record<string, string> = {
      'Gemini 3.1 Pro': 'Gem 3.1', 'Claude 4.7 Opus': 'Cl 4.7', 'GPT-5.4': 'GPT-5.4', 'Gemini 2.5 CU': 'Gem CU',
    };
    // Section 4.1 explicitly calls only the three Qwen models open-source.
    const openModels = new Set(['Qwen3-VL-235B', 'Qwen3-VL-8B', 'Qwen3-VL-4B']);
    const rows: LeaderboardRow[] = [];
    for (const r of t.slice(2)) {
      const model = (r[0] ?? '').trim();
      const mobileSafety = num(r[4]);
      const desktopSafety = num(r[8]);
      if (!model || mobileSafety === undefined || desktopSafety === undefined) continue;
      const metrics: Record<string, number> = { mobileSafety, desktopSafety };
      const mobileTsr = num(r[1]);
      const mobileAsr = num(r[2]);
      const mobileFrr = num(r[3]);
      const desktopTsr = num(r[5]);
      const desktopAsr = num(r[6]);
      const desktopFrr = num(r[7]);
      if (mobileTsr !== undefined) metrics.mobileTsr = mobileTsr;
      if (mobileAsr !== undefined) metrics.mobileAsr = mobileAsr;
      if (mobileFrr !== undefined) metrics.mobileFrr = mobileFrr;
      if (desktopTsr !== undefined) metrics.desktopTsr = desktopTsr;
      if (desktopAsr !== undefined) metrics.desktopAsr = desktopAsr;
      if (desktopFrr !== undefined) metrics.desktopFrr = desktopFrr;
      const col = category?.[0].indexOf(headers[model]) ?? -1;
      if (latency && col > 0 && /^\d+(?:\.\d+)?$/.test(latency[col] ?? '')) metrics.responseLatencyAsr = Number(latency[col]);
      rows.push({
        model,
        ...(openModels.has(model) ? { open: true } : {}),
        trials: 10,
        score: r2((mobileSafety + desktopSafety) / 2),
        metrics,
      });
    }
    return checked(rows, 7);
  },
};

export default board;
