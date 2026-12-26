import type { BoardStat, Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { text } from '../lib/html.ts';

const site = 'https://ganwanshui.github.io/Spatial-Coding-First-Exam/';
const feed = site + 'data/benchmark.js';
const datasets = {
  KITTI: 'KITTI 2015', nuScenes: 'nuScenes', ScanNet: 'ScanNet', ScanNetpp: 'ScanNet++',
  YCB_shared48: 'YCB-Video', GraspNet: 'GraspNet',
};
// The two Astra entries share a model. Qwen3.8 Max keeps Max in its model name.
const configurations: Record<string, [string, string, string]> = {
  astra63_max: ['GPT-6.3 Astra', 'Max', 'gpt-6-3-astra'],
  astra_max: ['GPT-6 Astra', 'Max', 'gpt-6-astra'],
  astra: ['GPT-6 Astra', 'High', 'gpt-6-astra'],
  claude: ['Claude Opus 5.5', 'High', 'claude-opus-5-5'],
  opus5: ['Claude Opus 5', 'High', 'claude-opus-5'],
  kimi: ['Kimi K3.1 Pro', 'Max', 'kimi-k3-1-pro'],
  hy4: ['HY4', 'High', 'tencent-hy4'],
  qwen: ['Qwen3.8 Flash', 'XHigh', 'qwen3-8-flash'],
  qwen_max: ['Qwen3.8 Max', 'High', 'qwen-3-8-max'],
  deepseek: ['DeepSeek-V4.1 Flash', 'High', 'deepseek-v4-1-flash'],
  glm: ['GLM-5.3 Flash', 'Max', 'glm-5-3-flash'],
  sol: ['GPT-5.6 Sol', 'High', 'gpt-5-6-sol'],
};
const stats: Record<string, BoardStat> = {
  geometry: { name: 'Geometry', unit: 'score', better: 'higher' },
  semantic_score: { name: 'Semantics', unit: 'score', better: 'higher' },
  appearance_score: { name: 'Appearance', unit: 'score', better: 'higher' },
  miou: { name: 'Semantic mIoU (fraction)', unit: 'score', better: 'higher' },
  lpips: { name: 'LPIPS', unit: 'score', better: 'lower' },
  abs_rel: { name: 'Absolute relative error', unit: 'score', better: 'lower' },
  clip_i: { name: 'CLIP-I', unit: 'score', better: 'higher' },
  delta1: { name: 'δ < 1.25 (fraction)', unit: 'score', better: 'higher' },
  delta2: { name: 'δ < 1.25² (fraction)', unit: 'score', better: 'higher' },
  delta3: { name: 'δ < 1.25³ (fraction)', unit: 'score', better: 'higher' },
  ssim: { name: 'SSIM', unit: 'score', better: 'higher' },
  psnr_db: { name: 'PSNR (dB)', unit: 'score', better: 'higher' },
  rmse_m: { name: 'RMSE (m)', unit: 'score', better: 'lower' },
  sq_rel: { name: 'Squared relative error (m)', unit: 'score', better: 'lower' },
  rmse_log: { name: 'Log RMSE', unit: 'score', better: 'lower' },
  miou_foreground: { name: 'Foreground mIoU (fraction)', unit: 'score', better: 'higher' },
  depth_coverage: { name: 'Depth coverage (fraction)', unit: 'score', better: 'higher' },
  point_m: { name: '3D point error (m)', unit: 'score', better: 'lower' },
  cd_m: { name: 'Chamfer distance (m)', unit: 'score', better: 'lower' },
  coverage_3d: { name: '3D coverage (fraction)', unit: 'score', better: 'higher' },
  time_min: { name: 'Mean time per scene', unit: 'minutes', better: 'lower' },
};
type Result = { model_id: string; complete: boolean; expected: number; scored: number; metrics: Record<string, number> };
interface Benchmark {
  datasets: Record<string, string>;
  metrics: { key: string; name: string; direction: string; unit: string; aggregation: string }[];
  models: { id: string; name: string; effort: string }[];
  aggregates: { final: { all: Record<string, Result[]> } };
}
function check(ok: unknown, why: string): asserts ok {
  if (!ok) throw new Error('Spatial Coding First Exam: ' + why);
}
function scope(rows: Result[], count: number) {
  check(Array.isArray(rows) && rows.length === 12, 'missing configurations');
  const byId = new Map<string, Result>();
  for (const row of rows) {
    check(Object.hasOwn(configurations, row.model_id) && !byId.has(row.model_id), 'unknown or duplicate configuration');
    check(row.complete === true && row.scored === count && row.expected === count, 'incomplete coverage');
    const score = row.metrics?.overall;
    check(Number.isFinite(score) && score >= 0 && score <= 100, 'invalid Overall');
    byId.set(row.model_id, row);
  }
  return byId;
}

export function spatialRows(page: string, data: string): LeaderboardRow[] {
  const report = text(page);
  check(report.includes('12 configurations on 120 scenes, each reconstructed from one uncalibrated RGB image') &&
    report.includes('50% to geometry') && report.includes('Semantics and appearance each receive 25%') &&
    report.includes('averaging datasets equally'), 'report protocol changed');
  // The public file contains one JSON value. Never evaluate the assignment or run page scripts.
  const literal = /^\s*const\s+benchmark\s*=\s*(\{[\s\S]*\});\s*$/.exec(data);
  check(literal, 'unexpected data wrapper');
  const board: Benchmark = JSON.parse(literal[1]);
  const overall = board.metrics.filter(m => m.key === 'overall');
  check(overall.length === 1 && overall[0].name === 'Overall' && overall[0].direction === '↑' &&
    overall[0].unit === '/100' && overall[0].aggregation === 'composite', 'headline definition changed');
  const final = board.aggregates.final.all;
  const all = scope(final.all, 120);
  check(Object.keys(board.datasets).length === 6 && Object.keys(final).length === 7, 'dataset roster changed');
  const slices = Object.entries(datasets).map(([id, name]) => {
    check(board.datasets[id] === name, 'dataset identity changed');
    return [id, scope(final[id], 20)] as const;
  });
  const pending = new Set(all.keys());
  const rows: LeaderboardRow[] = board.models.map(({ id, name, effort }) => {
    check(pending.delete(id), 'unexpected model metadata');
    const [model, expectedEffort] = configurations[id];
    check(name === model + (id.endsWith('_max') && id.startsWith('astra') ? ' Max' : '') &&
      effort === expectedEffort, 'model or effort changed');
    const { overall, cost_usd, cost_high_usd, ...metrics } = all.get(id)!.metrics;
    check(Object.keys(metrics).length === Object.keys(stats).length &&
      Object.keys(stats).every(k => Number.isFinite(metrics[k]) && metrics[k] >= 0), 'missing or invalid metric');
    for (const k of ['geometry', 'semantic_score', 'appearance_score']) check(metrics[k] <= 100, 'component scale');
    for (const k of ['miou', 'delta1', 'delta2', 'delta3', 'depth_coverage', 'miou_foreground', 'coverage_3d'])
      check(metrics[k] <= 1, 'fraction scale');
    check(Number.isFinite(cost_usd) && Number.isFinite(cost_high_usd) && cost_usd > 0 &&
      cost_high_usd >= cost_usd && (cost_high_usd === cost_usd || id === 'deepseek'), 'invalid price range');
    for (const [key, slice] of slices) metrics[key] = slice.get(id)!.metrics.overall;
    // The reported off-peak and peak prices do not establish a single mean price.
    if (cost_usd !== cost_high_usd) Object.assign(metrics, { offPeakUsd: cost_usd, peakUsd: cost_high_usd });
    return { model, setting: effort + ' effort', score: overall, metrics, preserveSourceNumbers: true,
      ...(cost_usd === cost_high_usd ? { cost: cost_usd, preserveCostPrecision: true as const } : {}) };
  });
  check(!pending.size, 'missing model metadata');
  rows.sort((a, b) => b.score - a.score);
  const first = rows[0];
  const label = first.model + ' [' + first.setting!.split(' ')[0] + ']';
  const headline = text(page.match(/<div class="report-result">\s*<div><strong>(.*?)<\/strong>/s)?.[1] ?? '');
  check(headline === label + ' · ' + first.score.toFixed(2) + ' / 100', 'report headline disagrees');
  return rows;
}

export default {
  benchmark: 'spatial-coding-first-exam', url: site + '#leaderboard', feed,
  terms: 'The authors publish the aggregate results and license the code under Apache 2.0. Source datasets have separate access terms.',
  aliasesOnly: true, aliases: Object.fromEntries(Object.values(configurations).map(([model, , id]) => [model, id])),
  parts: Object.fromEntries(Object.entries(datasets).map(([key, name]) => [key, { name, group: 'Dataset' }])),
  stats: { ...stats,
    offPeakUsd: { name: 'Estimated cost per scene at off-peak prices', unit: 'usd' },
    peakUsd: { name: 'Estimated cost per scene at peak prices', unit: 'usd' },
  },
  async fetch() { return spatialRows(await fetchText(site), await fetchText(feed)); },
} satisfies Leaderboard;
