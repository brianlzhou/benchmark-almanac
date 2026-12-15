// RoboClock (UC San Diego): time-aware robotic manipulation benchmark.
// Parses window.ROBOCLOCK_DATA from data/content.js, using Latency-Aligned Task Success Rate (LTSR %) as headline.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { jsonAfter } from '../lib/html.ts';
import { guardAmbiguousModel } from '../lib/boards/lb-sa-html-util.ts';

const PAGE = 'https://roboclockai.github.io/';

interface ScoreSet {
  ps?: number | null;
  psr?: number | null;
  tsr?: number | null;
  ltsr?: number | null;
}

interface RoboClockRow {
  model?: string;
  backbone?: string;
  interface?: string;
  family?: string;
  condition?: string;
  fineTuned?: boolean;
  openWeight?: boolean;
  comparison?: string;
  scores?: {
    A?: ScoreSet;
    B?: ScoreSet;
    C?: ScoreSet;
    Overall?: ScoreSet;
  };
}

// The page presents the same four measures for each category. LTSR
// already appears in parts. PS is null on end-to-end comparisons.
const categories = [['A', 'Window'], ['B', 'Reactive'], ['C', 'Throughput']] as const;
const diagnostics = [
  ['ps', 'Physical milestone progress', 'Timing relaxed and inference paused. Unreported for end-to-end comparisons.'],
  ['psr', 'Physical success rate', 'Physical goal completion with timing relaxed and inference paused.'],
  ['tsr', 'Temporal success rate', 'Joint physical and temporal success with inference paused.'],
] as const;

const board: Leaderboard = {
  benchmark: 'roboclock',
  url: `${PAGE}#leaderboard`,
  feed: `${PAGE}data/content.js`,
  terms: 'Public static GitHub Pages leaderboard published by the RoboClock authors at UC San Diego.',
  harnesses: 'system',
  parts: {
    catA: { name: 'A Window', group: 'Category', unit: '%' },
    catB: { name: 'B Reactive', group: 'Category', unit: '%' },
    catC: { name: 'C Throughput', group: 'Category', unit: '%' },
  },
  stats: {
    ps: { name: diagnostics[0][1], unit: '%', better: 'higher', note: diagnostics[0][2] },
    ...Object.fromEntries(categories.flatMap(([key, name]) =>
      diagnostics.map(([metric, label, note]) => [metric + key, {
        name: key + ' ' + name + ' · ' + label, unit: '%', better: 'higher' as const, note,
      }]))),
    psr: { name: 'Physical success rate', unit: '%', better: 'higher' },
    tsr: { name: 'Temporal success rate', unit: '%', better: 'higher', note: 'Joint physical and temporal success with inference paused.' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchText(PAGE);
    const src = html.match(/<script[^>]*src="(data\/content\.js[^"]*)"/i)?.[1] ?? 'data/content.js';
    const js = await fetchText(new URL(src, PAGE).href);
    const data = jsonAfter<{ leaderboard?: { rows?: RoboClockRow[] } }>(js, 'window.ROBOCLOCK_DATA =');
    const list = data.leaderboard?.rows ?? [];
    if (!list.length) throw new Error('RoboClock leaderboard.rows empty');
    const rows: LeaderboardRow[] = [];
    for (const r of list) {
      const score = r.scores?.Overall?.ltsr;
      if (typeof score !== 'number' || !Number.isFinite(score)) continue;
      const isInterface = r.comparison === 'interfaces';
      const rawModel = (isInterface ? r.backbone ?? r.model : r.model)?.trim();
      if (!rawModel) continue;
      const harness = r.interface?.trim() || (isInterface ? r.model?.trim() : undefined);
      const setting = r.comparison === 'end-to-end' ? (r.fineTuned ? 'fine-tuned' : 'base') : r.condition?.trim() || undefined;
      const metrics: Record<string, number> = {};
      for (const [key] of categories) {
        for (const [metric] of diagnostics) {
          const value = r.scores?.[key]?.[metric];
          if (typeof value === 'number' && Number.isFinite(value)) metrics[metric + key] = value;
        }
      }
      if (typeof r.scores?.Overall?.ps === 'number') metrics.ps = r.scores.Overall.ps;
      if (typeof r.scores?.A?.ltsr === 'number') metrics.catA = r.scores.A.ltsr;
      if (typeof r.scores?.B?.ltsr === 'number') metrics.catB = r.scores.B.ltsr;
      if (typeof r.scores?.C?.ltsr === 'number') metrics.catC = r.scores.C.ltsr;
      if (typeof r.scores?.Overall?.psr === 'number') metrics.psr = r.scores.Overall.psr;
      if (typeof r.scores?.Overall?.tsr === 'number') metrics.tsr = r.scores.Overall.tsr;
      rows.push({
        model: guardAmbiguousModel(rawModel),
        score,
        ...(harness ? { harness } : {}),
        ...(setting ? { setting } : {}),
        ...(typeof r.openWeight === 'boolean' ? { open: r.openWeight } : {}),
        ...(Object.keys(metrics).length ? { metrics } : {}),
      });
    }
    if (rows.length < 15) throw new Error(`RoboClock has only ${rows.length} rows`);
    return rows;
  },
};

export default board;
