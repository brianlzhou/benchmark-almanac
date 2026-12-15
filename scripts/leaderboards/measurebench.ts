// The source reports no overall score. The headline is the plain mean of the 2 parts, computed by this importer.
// MeasureBench evaluates vision-language models on reading measuring instruments across real-world and synthetic image subsets.
// Table 2 reports Overall, Value, Unit and readout-type accuracies (%) on both subsets for 18 models.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperHtml } from '../lib/boards/arxiv-throttled.ts';
import { checked, flatPaperTables, grid } from '../lib/boards/arxiv-span-tables.ts';
import { num } from '../lib/html.ts';

const FEED = 'https://arxiv.org/html/2510.26865';
const r2 = (v: number) => Math.round(v * 100) / 100;

const board: Leaderboard = {
  benchmark: 'measurebench',
  static: 'paper',
  url: 'https://arxiv.org/abs/2510.26865',
  feed: FEED,
  terms: 'Published by the authors on arXiv at https://arxiv.org/abs/2510.26865 with robots.txt allowing HTML access.',
  aliases: {
    'Qwen3-VL-235B': 'qwen3-vl-235b-a22b',
  },
  headline: 'Table 2 reports overall accuracy separately for the real-world and synthetic subsets without a combined average, so this is the plain mean of both subset overall accuracies.',
  parts: {
    realOvr: { name: 'Real-world overall', unit: '%', better: 'higher' },
    synthOvr: { name: 'Synthetic overall', unit: '%', better: 'higher' },
  },
  stats: {
    realVal: { name: 'Real-world value accuracy', unit: '%', better: 'higher' },
    realUnit: { name: 'Real-world unit accuracy', unit: '%', better: 'higher' },
    realDial: { name: 'Real-world dial', unit: '%', better: 'higher' },
    realDig: { name: 'Real-world digital', unit: '%', better: 'higher' },
    realLin: { name: 'Real-world linear', unit: '%', better: 'higher' },
    realCom: { name: 'Real-world composite', unit: '%', better: 'higher' },
    synthVal: { name: 'Synthetic value accuracy', unit: '%', better: 'higher' },
    synthUnit: { name: 'Synthetic unit accuracy', unit: '%', better: 'higher' },
    synthDial: { name: 'Synthetic dial', unit: '%', better: 'higher' },
    synthDig: { name: 'Synthetic digital', unit: '%', better: 'higher' },
    synthLin: { name: 'Synthetic linear', unit: '%', better: 'higher' },
    synthCom: { name: 'Synthetic composite', unit: '%', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const ts = flatPaperTables(await paperHtml(FEED)).map(grid);
    const t = ts.find((g) => g[0]?.[0] === 'Model' && g[0]?.[1] === 'Real-world subset' && g[1]?.[1] === 'Ovr');
    if (!t) throw new Error('MeasureBench Table 2 not found');

    const rows: LeaderboardRow[] = [];
    for (const r of t.slice(2)) {
      const rawModel = (r[0] ?? '').trim();
      const realOvr = num(r[1]);
      const synthOvr = num(r[8]);
      if (!rawModel || realOvr === undefined || synthOvr === undefined) continue;
      let model = rawModel;
      let setting: string | undefined;
      if (/^Gemini[- ]?2\.5[- ]?Flash$/i.test(rawModel)) {
        model = 'Gemini 2.5 Flash (snapshot unspecified)';
      } else if (/^Gemini[- ]?2\.5[- ]?Flash-thinking$/i.test(rawModel)) {
        model = 'Gemini 2.5 Flash (snapshot unspecified)';
        setting = 'Thinking';
      }
      const metrics: Record<string, number> = { realOvr, synthOvr };
      const fields: [string, number][] = [
        ['realVal', 2], ['realUnit', 3], ['realDial', 4], ['realDig', 5], ['realLin', 6], ['realCom', 7],
        ['synthVal', 9], ['synthUnit', 10], ['synthDial', 11], ['synthDig', 12], ['synthLin', 13], ['synthCom', 14],
      ];
      for (const [k, i] of fields) {
        const v = num(r[i]);
        if (v !== undefined) metrics[k] = v;
      }
      rows.push({
        model,
        ...(setting ? { setting } : {}),
        score: r2((realOvr + synthOvr) / 2),
        metrics,
      });
    }
    return checked(rows, 18);
  },
};

export default board;
