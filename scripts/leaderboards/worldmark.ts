import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, firstNum, isRefRow, parseLtxTables, round } from '../lib/boards/np-ax5-tables.ts';

const MODEL_MAP: Record<string, string> = {
  'hy-gamecraft 1.0': 'Hunyuan-GameCraft 1.0',
  'lyra 2.0': 'NVIDIA Lyra 2.0',
};

const board: Leaderboard = {
  benchmark: 'worldmark',
  static: 'paper',
  url: 'https://arxiv.org/abs/2604.21686',
  feed: 'https://arxiv.org/html/2604.21686',
  terms: 'Table 3 from the WorldMark paper (arXiv:2604.21686, CC BY 4.0).',
  headline: 'Overall 13-metric mean score (%) across the First-Person Real and First-Person Stylized splits (250 interactive videos per model).',
  parts: {
    fpReal: 'First-Person Real',
    fpStylized: 'First-Person Stylized',
    actionDynamics: 'Action Dynamics',
    worldMemory: 'World Memory',
    visualQuality: 'Visual Quality',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml('2604.21686');
    const tables = parseLtxTables(html);
    const t = tables.find((x) => /Table\s+3\b/i.test(x.caption) && /First-Person Real and Stylized/i.test(x.caption));
    if (!t) throw new Error('WorldMark Table 3 not found');

    type SplitVals = { all13: number[]; ad8: number[]; wm3: number[]; vq2: number[] };
    const byModel = new Map<string, { real?: SplitVals; stylized?: SplitVals }>();
    let split: 'real' | 'stylized' | '' = '';

    for (const r of t.rows.slice(3)) {
      const name = r[0]?.trim() ?? '';
      if (!name) continue;
      if (/^First-Person Real$/i.test(name)) {
        split = 'real';
        continue;
      }
      if (/^First-Person Stylized$/i.test(name)) {
        split = 'stylized';
        continue;
      }
      if (!split || isRefRow(name)) continue;
      const vals = r.slice(1, 14).map((c) => firstNum(c));
      if (vals.length !== 13 || vals.some((v) => v === undefined)) continue;
      const nums = vals as number[];
      const entry = byModel.get(name) ?? {};
      entry[split] = {
        all13: nums,
        ad8: nums.slice(0, 8),
        wm3: nums.slice(8, 11),
        vq2: nums.slice(11, 13),
      };
      byModel.set(name, entry);
    }

    const avg = (xs: number[]) => xs.reduce((a, b) => a + b, 0) / xs.length;
    const rows: LeaderboardRow[] = [];
    for (const [rawName, v] of byModel) {
      if (!v.real || !v.stylized) continue;
      const fpReal = avg(v.real.all13);
      const fpStylized = avg(v.stylized.all13);
      const overall = (fpReal + fpStylized) / 2;
      const actionDynamics = (avg(v.real.ad8) + avg(v.stylized.ad8)) / 2;
      const worldMemory = (avg(v.real.wm3) + avg(v.stylized.wm3)) / 2;
      const visualQuality = (avg(v.real.vq2) + avg(v.stylized.vq2)) / 2;
      const model = MODEL_MAP[rawName.toLowerCase()] ?? rawName;
      rows.push({
        model,
        score: round(overall, 2),
        metrics: {
          fpReal: round(fpReal, 2),
          fpStylized: round(fpStylized, 2),
          actionDynamics: round(actionDynamics, 2),
          worldMemory: round(worldMemory, 2),
          visualQuality: round(visualQuality, 2),
        },
      });
    }
    return rows;
  },
};

export default board;
