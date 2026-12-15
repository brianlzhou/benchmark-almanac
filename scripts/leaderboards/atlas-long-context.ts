// ATLAS (Meituan) evaluates long-context reasoning across Foundational, Application and Holistic dimensions up to 128K and 1M tokens using harmonic-mean ATLAScore.
// Table 11 (8K-1M full span, 26 model configurations) is the headline, with Table 10 (8K-128K) ATLAScore stored in stats.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperHtml } from '../lib/boards/arxiv-throttled.ts';
import { checked, flatPaperTables, grid } from '../lib/boards/arxiv-span-tables.ts';
import { num } from '../lib/html.ts';

const FEED = 'https://arxiv.org/html/2605.28079';
const r2 = (v: number) => Math.round(v * 100) / 100;

function parsePm(cell: string | undefined): { val?: number; ci?: number } {
  const m = (cell ?? '').match(/(\d+(?:\.\d+)?)\s*(?:±|\\pm)\s*(\d+(?:\.\d+)?)/);
  if (m) return { val: num(m[1]), ci: num(m[2]) };
  return { val: num(cell) };
}

const board: Leaderboard = {
  benchmark: 'atlas-long-context',
  static: 'paper',
  url: 'https://arxiv.org/abs/2605.28079',
  feed: FEED,
  terms: 'Published by the authors on arXiv at https://arxiv.org/abs/2605.28079 with robots.txt allowing HTML access.',
  aliases: {
    'Kimi-K2-0905-Instruct': 'kimi-k2-sep-2025',
    'Qwen3-235B-A22B-2507-Instruct': 'qwen3-235b-a22b-instruct-jul-2025',
    'Qwen3-30B-A3B-2507-Instruct': 'qwen3-30b-a3b-instruct-jul-2025',
  },
  headline: 'Full-span 8K to 1M token ATLAScore from Table 11, with 8K to 128K ATLAScore from Table 10 in stats.',
  parts: {
    foundational: { name: 'Foundational (8K-1M)', unit: 'score', better: 'higher' },
    application: { name: 'Application (8K-1M)', unit: 'score', better: 'higher' },
    holistic: { name: 'Holistic (8K-1M)', unit: 'score', better: 'higher' },
  },
  stats: {
    score128k: { name: 'ATLAScore (8K-128K)', unit: 'score', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const ts = flatPaperTables(await paperHtml(FEED)).map(grid);
    const atlasTables = ts.filter(
      (g) => g[0]?.[1] === 'Model' && g[0]?.[2] === 'Foundational' && g[0]?.[5] === 'ATLAScore',
    );
    if (atlasTables.length < 2) throw new Error('ATLAS Tables 10 and 11 not found');

    const map128 = new Map<string, number>();
    for (const r of atlasTables[0].slice(1)) {
      const raw = (r[1] ?? '').trim();
      const val = parsePm(r[5]).val;
      if (raw && val !== undefined) map128.set(raw, val);
    }

    const rows: LeaderboardRow[] = [];
    for (const r of atlasTables[1].slice(1)) {
      const raw = (r[1] ?? '').trim();
      if (!raw) continue;
      const modeMatch = raw.match(/\s*\((high|xhigh|max|medium|low|Reasoning|Non-reasoning)\)$/i);
      const model = modeMatch ? raw.replace(modeMatch[0], '').trim() : raw;
      const setting = modeMatch ? modeMatch[1] : undefined;
      const main = parsePm(r[5]);
      if (main.val === undefined) continue;
      const found = parsePm(r[2]).val;
      const app = parsePm(r[3]).val;
      const hol = parsePm(r[4]).val;
      const s128 = map128.get(raw);
      const metrics: Record<string, number> = {};
      if (found !== undefined) metrics.foundational = found;
      if (app !== undefined) metrics.application = app;
      if (hol !== undefined) metrics.holistic = hol;
      if (s128 !== undefined) metrics.score128k = s128;
      rows.push({
        model,
        ...(setting ? { setting } : {}),
        score: main.val,
        ...(main.ci !== undefined ? { low: r2(main.val - main.ci), high: r2(main.val + main.ci) } : {}),
        metrics,
      });
    }
    return checked(rows, 26);
  },
};

export default board;
