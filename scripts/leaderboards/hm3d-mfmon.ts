// HM3D-MFMON evaluates cross-floor multi-object navigation across 927 multi-floor Habitat-Matterport 3D episodes.
// Table 1 reports overall Success Rate (SR), SPL, Progress (PR) and PPL for 3 navigation methods (OneMap, LifelongCrossNav w/o CT Memory and LifelongCrossNav), joined with Table 3 Cross-Floor SR.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperHtml } from '../lib/boards/arxiv-throttled.ts';
import { checked, flatPaperTables, grid } from '../lib/boards/arxiv-span-tables.ts';
import { num } from '../lib/html.ts';

const FEED = 'https://arxiv.org/html/2608.07079';

const board: Leaderboard = {
  benchmark: 'hm3d-mfmon',
  static: 'paper',
  url: 'https://arxiv.org/abs/2608.07079',
  feed: FEED,
  terms: 'Published by the authors on arXiv at https://arxiv.org/abs/2608.07079 with robots.txt allowing HTML access.',
  parts: {
    crossFloorSr: { name: 'Cross-Floor-Required SR (288 episodes)', unit: 'score', better: 'higher' },
  },
  stats: {
    crossFloorSpl: { name: 'Cross-Floor-Required SPL', unit: '%' },
    crossFloorPr: { name: 'Cross-Floor-Required PR', unit: '%' },
    crossFloorPpl: { name: 'Cross-Floor-Required PPL', unit: '%' },
    ...Object.fromEntries([['global', 'All episodes'], ['crossFloorGlobal', 'Cross-Floor-Required']].flatMap(([key, label]) =>
      ['SR', 'SPL'].flatMap(metric => [1, 2, 3].map(stage => [
        key + metric + stage, { name: label + ' global ' + metric + ' at stage ' + stage, unit: '%', better: 'higher' },
      ])))),
    ...Object.fromEntries([['yolo', 'YOLOv7'], ['dfine', 'D-FINE-X']].flatMap(([key, label]) =>
      ['SR', 'SPL', 'PR', 'PPL'].map(metric => [key + metric, {
        name: label + ' ' + metric, unit: '%', note: 'Table 2 compares this variant with the full LifelongCrossNav configuration, D-FINE-X + Sem Gate, on 927 episodes.',
      }]))),
    spl: { name: 'Success weighted by Path Length (SPL)', unit: 'score', better: 'higher' },
    pr: { name: 'Progress (PR)', unit: 'score', better: 'higher' },
    ppl: { name: 'Progress weighted by Path Length (PPL)', unit: 'score', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const ts = flatPaperTables(await paperHtml(FEED)).map(grid);
    const matching = ts.filter(
      (g) => g[0]?.[0] === 'Method' && g[0]?.length === 5 && g[0]?.[1]?.startsWith('SR') && g[0]?.[4]?.startsWith('PPL'),
    );
    if (matching.length < 2) throw new Error('HM3D-MFMON Tables 1 and 3 not found');

    const tAll = matching[0];
    const tCross = matching[1];
    const stages = ts.filter(t => t[0]?.[1]?.startsWith('Global SR') && t[0]?.[4]?.startsWith('Global SPL'));
    const ablation = ts.find(t => t[0]?.[1] === 'Perception Configuration');
    if (stages.length !== 2 || !ablation) throw new Error('HM3D-MFMON supplementary tables missing');
    const crossMap = new Map<string, number>();
    for (const r of tCross.slice(1)) {
      const m = (r[0] ?? '').trim();
      const v = num(r[1]);
      if (m && v !== undefined) crossMap.set(m, v);
    }

    const rows: LeaderboardRow[] = [];
    for (const r of tAll.slice(1)) {
      const raw = (r[0] ?? '').trim();
      const score = num(r[1]);
      if (!raw || score === undefined) continue;
      let model = raw;
      let setting: string | undefined;
      if (/^w\/o CT Memory$/i.test(raw)) {
        model = 'LifelongCrossNav';
        setting = 'w/o CT Memory';
      }
      const metrics: Record<string, number> = {};
      const spl = num(r[2]);
      const pr = num(r[3]);
      const ppl = num(r[4]);
      const cf = crossMap.get(raw);
      if (spl !== undefined) metrics.spl = spl;
      if (pr !== undefined) metrics.pr = pr;
      if (ppl !== undefined) metrics.ppl = ppl;
      if (cf !== undefined) metrics.crossFloorSr = cf;
      const append = (key: string, cell: string | undefined) => {
        const value = cell === undefined ? undefined : num(cell);
        if (value === undefined) throw new Error('Missing HM3D-MFMON ' + key);
        metrics[key] = value;
      };
      const cross = tCross.find(row => row[0] === raw);
      ['Spl', 'Pr', 'Ppl'].forEach((suffix, i) => append('crossFloor' + suffix, cross?.[2 + i]));
      stages.forEach((table, i) => {
        const entry = table.find(row => row[0] === raw);
        const prefix = i === 0 ? 'global' : 'crossFloorGlobal';
        if (num(entry?.[3] ?? '') !== (i === 0 ? score : cf)) throw new Error('Unexpected global success rate');
        ['SR1', 'SR2', 'SR3', 'SPL1', 'SPL2', 'SPL3'].forEach((suffix, j) => append(prefix + suffix, entry?.[1 + j]));
      });
      if (raw === 'LifelongCrossNav') {
        const full = ablation.find(row => row[0] === raw && row[1] === 'D-FINE-X + Sem Gate');
        if (!full || ![score, spl, pr, ppl].every((v, j) => num(full[2 + j]) === v)) throw new Error('Unexpected Table 2 reference row');
        for (const [label, key] of [['YOLOv7', 'yolo'], ['D-FINE-X', 'dfine']]) {
          const variant = ablation.find(row => row[0] === raw && row[1] === label);
          ['SR', 'SPL', 'PR', 'PPL'].forEach((metric, j) => append(key + metric, variant?.[2 + j]));
        }
      }
      rows.push({
        model,
        ...(setting ? { setting } : {}),
        score,
        metrics,
      });
    }
    return checked(rows, 3);
  },
};

export default board;
