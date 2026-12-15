// The source reports no overall score across tasks. The headline is the plain mean of the 4 paired V/S/C tasks, computed by this importer.
// VeriWorld evaluates interactive 3D spatial reasoning and code-as-action control under Visual (V), Structured (S) and Combined (C) input conditions.
// Appendix Tables 9 to 12 report matched-seed pass rates (0 to 1) across PlaceOnBottom, BoxFold, MovingShooter and LightWar for 10 full-coverage models under V, S and C (30 rows).
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperHtml } from '../lib/boards/arxiv-throttled.ts';
import { checked, flatPaperTables, grid } from '../lib/boards/arxiv-span-tables.ts';
import { num } from '../lib/html.ts';

const FEED = 'https://arxiv.org/html/2611.30226';
const r4 = (v: number) => Math.round(v * 10000) / 10000;

function leadNum(s: string | undefined): number | undefined {
  const m = (s ?? '').trim().match(/^(\d+(?:\.\d+)?)/);
  return m ? num(m[1]) : undefined;
}

const TASKS = ['placeOnBottom', 'boxFold', 'movingShooter', 'lightWar'] as const;
const SETTINGS: [number, string][] = [
  [2, 'V (rendered)'],
  [3, 'S (structured)'],
  [4, 'C (combined)'],
];

const board: Leaderboard = {
  benchmark: 'veriworld',
  static: 'paper',
  url: 'https://arxiv.org/abs/2611.30226',
  feed: FEED,
  terms: 'Published by the authors on arXiv at https://arxiv.org/abs/2611.30226 with robots.txt allowing HTML access.',
  headline: 'Appendix Tables 9 to 12 report matched-seed pass rates (0 to 1) separately for PlaceOnBottom, BoxFold, MovingShooter and LightWar without a cross-task summary, so this is the plain mean across all four paired tasks for models evaluated on every task.',
  parts: {
    placeOnBottom: { name: 'PlaceOnBottom', unit: 'score', better: 'higher' },
    boxFold: { name: 'BoxFold', unit: 'score', better: 'higher' },
    movingShooter: { name: 'MovingShooter', unit: 'score', better: 'higher' },
    lightWar: { name: 'LightWar', unit: 'score', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const ts = flatPaperTables(await paperHtml(FEED)).map(grid);
    const vscTables = ts.filter(
      (g) =>
        g[0]?.[0] === 'Model' &&
        g[0]?.[1] === 'n' &&
        g[0]?.[2] === 'V' &&
        g[0]?.[3] === 'S' &&
        g[0]?.[4] === 'C' &&
        g.some((r) => /Macro-average/i.test(r[0] ?? '')),
    );
    if (vscTables.length !== 4) throw new Error(`Expected 4 paired V/S/C VeriWorld tables, found ${vscTables.length}`);

    const perTask = vscTables.map((t) => {
      const m = new Map<string, [number, number, number]>();
      for (const r of t.slice(1)) {
        const model = (r[0] ?? '').trim();
        if (!model || /Macro-average/i.test(model)) continue;
        const v = leadNum(r[2]);
        const s = leadNum(r[3]);
        const c = leadNum(r[4]);
        if (v !== undefined && s !== undefined && c !== undefined) {
          m.set(model, [v, s, c]);
        }
      }
      return m;
    });

    const models = [...perTask[0].keys()].filter((m) => perTask.every((map) => map.has(m)));
    const rows: LeaderboardRow[] = [];
    for (const rawModel of models) {
      const model = /^Gemini[- ]?2\.5[- ]?Flash$/i.test(rawModel)
        ? 'Gemini 2.5 Flash (snapshot unspecified)'
        : rawModel;
      SETTINGS.forEach(([, setting], sIdx) => {
        const vals = perTask.map((map) => map.get(rawModel)![sIdx]);
        const metrics: Record<string, number> = {};
        TASKS.forEach((k, idx) => { metrics[k] = vals[idx]; });
        rows.push({
          model,
          setting,
          score: r4(vals.reduce((a, b) => a + b, 0) / vals.length),
          metrics,
        });
      });
    }
    return checked(rows, 30);
  },
};

export default board;
