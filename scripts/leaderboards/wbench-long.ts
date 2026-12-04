// WBench-Long (Meituan LongCat and Fudan University, arXiv:2612.05396): 840 minute-to-hour first-person navigation
// sessions evaluating interactive video world models. The project page publishes the main 17-model leaderboard as a
// static HTML table grouped into Action-conditioned and Pose-conditioned models, ranked by Revisit Excess (gated
// revisit pass rate minus off-view pass rate, in percentage points). LingBot-World 2.0 appears in two parameter sizes
// (14B and 1.3B), which we disambiguate using the Params column to match the paper's naming.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { num, tables } from '../lib/html.ts';

const SITE = 'https://meituan-longcat.github.io/WBench/long/';

const parseSigned = (s: string | undefined): number | undefined => {
  if (!s) return undefined;
  return num(s.replace(/−/g, '-'));
};

const parseParams = (s: string | undefined): number | undefined => {
  const m = s?.match(/(\d+(?:\.\d+)?)\s*B/i);
  return m ? Number(m[1]) : undefined;
};

const board: Leaderboard = {
  benchmark: 'wbench-long',
  url: `${SITE}#leaderboard`,
  feed: `${SITE} (main leaderboard table, Revisit Excess)`,
  terms: 'Static GitHub Pages site of the WBench-Long project, which has no robots.txt; the WBench repository is MIT-licensed.',
  notModels: /^Static Baseline$/i,
  stats: {
    rre: { name: 'Relative rotation error', unit: 'score', better: 'lower' },
    rte: { name: 'Relative translation error', unit: 'score', better: 'lower' },
    revisit: { name: 'Revisit success', unit: '%', better: 'higher' },
    closed: { name: 'Closed-loop revisit', unit: '%', better: 'higher' },
    geometry: { name: 'Geometry error', unit: 'score', better: 'lower' },
    drift: { name: 'Visual drift', unit: '%', better: 'lower' },
    quality: { name: 'Visual quality', unit: 'score', better: 'higher' },
    degradation: { name: 'Quality degradation', unit: 'score', better: 'lower' },
    collapse: { name: 'Collapse rate', unit: '%', better: 'lower' },
    runtime: { name: 'Runtime ratio', unit: 'score', better: 'lower' },
    latency: { name: 'First-frame latency', unit: 'seconds', better: 'lower' },
    memory: { name: 'Peak GPU memory', unit: 'gb', better: 'lower' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchText(SITE);
    const allTables = tables(html);
    const main = allTables.find(
      (t) =>
        t.length >= 15 &&
        t.some((r) => r.some((c) => c.text === 'Excess') && r.some((c) => c.text === 'Revisit') && r.some((c) => c.text === 'Collapse')),
    );
    if (!main) throw new Error('WBench-Long leaderboard table not found');

    const headIdx = main.findIndex((r) => r[0]?.text === 'Model' && r[2]?.text === 'Excess');
    if (headIdx < 0) throw new Error('WBench-Long header row missing');

    // Count occurrences of model names so size variants (e.g. LingBot-World 2.0 14B vs 1.3B) stay distinct
    const nameCounts = new Map<string, number>();
    for (const r of main.slice(headIdx + 1)) {
      if (r.length >= 10) {
        const name = r[0]?.text.trim();
        if (name) nameCounts.set(name, (nameCounts.get(name) ?? 0) + 1);
      }
    }

    let conditioning: string | undefined;
    const rows: LeaderboardRow[] = [];
    for (const r of main.slice(headIdx + 1)) {
      if (r.length === 1) {
        const label = r[0]?.text.trim();
        if (label) conditioning = label;
        continue;
      }
      if (r.length < 15) continue;
      const baseName = r[0]?.text.trim();
      const paramStr = r[1]?.text.trim();
      const score = parseSigned(r[2]?.text);
      if (!baseName || score === undefined) continue;

      const model = (nameCounts.get(baseName) ?? 0) > 1 && paramStr ? `${baseName} ${paramStr}` : baseName;
      const params = parseParams(paramStr);
      const metrics: Record<string, number> = {};
      const cols: [string, number][] = [
        ['rre', 3],
        ['rte', 4],
        ['revisit', 7],
        ['closed', 8],
        ['geometry', 9],
        ['drift', 10],
        ['quality', 11],
        ['degradation', 12],
        ['collapse', 13],
        ['runtime', 14],
        ['latency', 15],
        ['memory', 16],
      ];
      for (const [k, idx] of cols) {
        const v = parseSigned(r[idx]?.text);
        if (v !== undefined) metrics[k] = v;
      }

      rows.push({
        model,
        score,
        setting: conditioning,
        open: true,
        params,
        metrics,
      });
    }
    if (rows.length < 15) throw new Error(`WBench-Long table returned only ${rows.length} rows`);
    return rows;
  },
};

export default board;
