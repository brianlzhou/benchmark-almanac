// The publisher lists separate clean-mesh and single-view settings. Noisy,
// photorealistic and multi-view inputs are extra measures, never new rows.
import type { BoardPart, BoardStat, Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';

const base = 'https://anniedoris.github.io/CADBench/';
const feed = base + 'static/leaderboard-data.json';
const source = {
  iou: 'average_aligned_iou_adjusted_median_across_all_benches',
  siou: 'average_aligned_surface_iou_adjusted_median_across_all_benches',
  cd: 'average_aligned_chamfer_distance_success_only_median_across_all_benches',
  vsr: 'average_vsr_across_all_benches',
  token_count: 'average_token_count_success_only_median_across_all_benches',
  op_count: 'average_total_operations_success_only_median_across_all_benches',
};
type Metric = keyof typeof source;
type Input = 'mesh' | 'image';
type Variant = 'photo' | 'multi' | 'noisy';
type Entry = { name: string; value: number } & Partial<Record<`${Variant}_${'value'|'delta'}`, number>>;
type Data = {
  metrics: Record<Metric, { source_key: string; image_entries: Entry[]; mesh_entries: Entry[] }>;
  complexity: { iou: Record<Input, Record<string, Record<string, number>>> };
};
const ids = new Map([
  ['CADFit', 'cadfit'], ['CAD-Recode', 'cadrecode'], ['CADEvolve', 'cadevolve'], ['Cadrille', 'cadrille_pc'],
  ['Godela', 'godela'], ['Claude Opus 4.7', 'claude4.7'], ['Gemini 3.1 Pro', 'gemini3.1'], ['GPT-5.4', 'gpt5.4'],
  ['Kimi K2.6', 'kimi_2.6'], ['Qwen 3.59B', 'qwen3.59b'], ['Qwen 3.527B', 'qwen3.527b'], ['CAD-Coder', 'cadcoder'],
]);
const parts: Record<string, BoardPart> = {};
for (const tier of ['easy', 'medium', 'hard']) {
  for (const group of ['B0', 'B0F', 'B1A', 'B1B']) parts[group + '_' + tier] = { name: group + ' ' + tier, group: 'Complexity' };
}
const stats: Record<string, BoardStat> = {
  siou: { name: 'Surface IoU', unit: '%', better: 'higher' },
  cd: { name: 'Chamfer distance on successful predictions', unit: 'score', better: 'lower' },
  vsr: { name: 'Validity-success rate', unit: '%', better: 'higher' },
  paperVsr: { name: 'CAD-Coder validity-success rate in Table 2', unit: '%', better: 'higher' },
  opCount: { name: 'Operation count on successful predictions', unit: 'count', better: 'lower' },
};
const variants: [Variant, string][] = [['noisy', 'Noisy mesh'], ['photo', 'Photorealistic image'], ['multi', 'Multi-view image']];
for (const [key, label] of variants) {
  stats[key] = { name: label + ' IoU', unit: '%', better: 'higher' };
  stats[key + 'Delta'] = { name: label + ' IoU change', unit: 'score', better: 'higher', note: 'Percentage points relative to idealized inputs.' };
}
function percent(v: number) {
  if (!Number.isFinite(v) || v < 0 || v > 1) throw new Error('CADBench: invalid rate');
  return Math.round(v * 1e6) / 1e4;
}
const board: Leaderboard = {
  benchmark: 'cadbench-2026', url: base + '#Leaderboard', feed, parts, stats,
  terms: 'The CADBench authors publish their leaderboard and data on the project site. Table 2 in arXiv:2605.10873 (CC BY 4.0) supplies the original results.',
  headline: 'Aggregate IoU as a percentage on clean meshes or single-view renders. The authors average median token and operation counts over successful predictions. CAD-Coder’s validity rate was 95% in Table 2 and is 94.6% on the leaderboard.',
  async fetch() {
    const d: Data = JSON.parse(await fetchText(feed));
    const rows: LeaderboardRow[] = [];
    for (const input of ['mesh', 'image'] as const) {
      const key = input === 'mesh' ? 'mesh_entries' : 'image_entries';
      const sets = new Map<Metric, Map<string, Entry>>();
      const main = d.metrics.iou[key];
      for (const k of Object.keys(source) as Metric[]) {
        const m = d.metrics[k];
        const records = new Map(m[key].map(r => [r.name, r]));
        if (source[k] !== m.source_key || records.size !== m[key].length || records.size !== main.length) {
          throw new Error('CADBench: changed metric or mismatched models');
        }
        sets.set(k, records);
      }
      for (const r of main) {
        function value(k: Metric) {
          const n = sets.get(k)?.get(r.name)?.value;
          if (n === undefined || !Number.isFinite(n) || n < 0) throw new Error('CADBench: invalid ' + k + ' for ' + r.name);
          return n;
        }
        const metrics: Record<string, number> = {
          siou: percent(value('siou')), cd: value('cd'), vsr: percent(value('vsr')), opCount: value('op_count'),
        };
        if (r.name === 'CAD-Coder' && input === 'image') metrics.paperVsr = 95;
        for (const [name] of variants) {
          const v = r[`${name}_value`], delta = r[`${name}_delta`];
          if (v === undefined && delta === undefined) continue;
          if (v === undefined || delta === undefined || !Number.isFinite(delta) || Math.abs(r.value + delta - v) > 0.00101) {
            throw new Error('CADBench: invalid input variant');
          }
          metrics[name] = percent(v);
          metrics[name + 'Delta'] = Math.round(delta * 1e6) / 1e4;
        }
        const id = ids.get(r.name);
        if (id) {
          const points = d.complexity.iou[input][id];
          if (!points || Object.keys(points).length !== 12) throw new Error('CADBench: changed complexity table');
          for (const k of Object.keys(parts)) metrics[k] = percent(points[k]);
        }
        // The site joins the 3.5 and parameter labels. Table 2 separates them.
        const model = r.name.replace(/^Qwen 3\.5(9|27)B$/, 'Qwen3.5-$1B');
        rows.push({ model, setting: input === 'mesh' ? 'Mesh-to-CAD' : 'Image-to-CAD',
          score: percent(r.value), tokens: value('token_count'), metrics });
      }
    }
    return checked(rows, 12);
  },
};
export default board;
