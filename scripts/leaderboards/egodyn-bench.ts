// Join the public results array to the repository by reviewed run id, display name
// and interface. The raw feed also contains partial submissions, duplicates, altered
// frames, text-only runs, encoding ablations and six-question geometric baselines.
import type { Leaderboard, LeaderboardRow, BoardPart, BoardStat } from './types.ts';
import { fetchJson, fetchText } from '../lib/util.ts';
import { guardRepoSnapshot } from '../lib/boards/repo-results.ts';
import { checkedRows } from '../lib/boards/lb-w4-webb-snapshot.ts';

const feed = 'https://raw.githubusercontent.com/TUM-AVS/EgoDyn-Bench/HEAD/leaderboard/results.json';
const page = 'https://tum-avs.github.io/EgoDyn-Bench-Website/';
const vision: Record<string, string> = {
  gemini3_pro: 'Gemini 3 Pro',
  cosmos_reason2_8b: 'Cosmos-Reason2-8B',
  qwen3vl_4B: 'Qwen3-VL-4B',
  qwen3vl_8b: 'Qwen3-VL-8B',
  internvl35_8b: 'InternVL3.5-8B',
  drivemm: 'DriveMM',
  claude_sonnet: 'Claude Sonnet 4.5',
  impromptu_vla_7b: 'Impromptu-VLA-7B',
  qwen3vl_2b: 'Qwen3-VL-2B',
  gemini2_flash: 'Gemini 2.0 Flash',
  internvl35_4b: 'InternVL3.5-4B',
  cosmos_reason2_2b: 'Cosmos-Reason2-2B',
  internvl3_2b: 'InternVL3-2B',
};
const trajectory: Record<string, string> = {
  internvl3_8b_w_traj: 'InternVL3-8B',
  gemini3_pro_w_traj: 'Gemini 3 Pro',
  claude_sonnet_answers_w_traj: 'Claude Sonnet 4.5',
  cosmos_reason2_8b_w_traj: 'Cosmos-Reason2-8B',
  gemini2_flash_w_traj: 'Gemini 2.0 Flash',
  qwen3vl_8b_w_traj: 'Qwen3-VL-8B (Summary)',
  impromptu_vla_7b_w_traj: 'Impromptu-VLA-7B',
};
const fields = ['parsable_coverage', 'accuracy', 'balanced_acc', 'macro_f1', 'temporal_balanced_acc', 'temporal_macro_f1', 'wemcr', 'consistency_coverage'];
const names: Record<string,string> = {
  n_total: 'Questions', n_parsed: 'Parsed answers', parsable_coverage: 'Parsable coverage',
  accuracy: 'Semantic accuracy', macro_f1: 'Semantic macro-F1', temporal_accuracy: 'Temporal accuracy',
  temporal_balanced_acc: 'Temporal balanced accuracy', temporal_macro_f1: 'Temporal macro-F1',
  emcr: 'Physics consistency rate', wemcr: 'Weighted physics consistency rate', mean_compliance: 'Mean compliance',
  rule_coverage: 'Rule coverage', n_rules_triggered: 'Rules triggered', consistency_coverage: 'Consistency coverage',
  n_evaluable: 'Evaluable clips', n_consistent: 'Consistent clips', mean_violations: 'Mean violations',
};
const timings: Record<string,BoardStat> = {
  n_requests: { name: 'Requests', unit: 'count' },
  total_inference_s: { name: 'Total inference time', unit: 'seconds', better: 'lower' },
  wall_clock_s: { name: 'Wall clock time', unit: 'seconds', better: 'lower' },
  mean_latency_s: { name: 'Mean latency', unit: 'seconds', better: 'lower' },
  median_latency_s: { name: 'Median latency', unit: 'seconds', better: 'lower' },
  p95_latency_s: { name: '95th percentile latency', unit: 'seconds', better: 'lower' },
  min_latency_s: { name: 'Minimum latency', unit: 'seconds', better: 'lower' },
  max_latency_s: { name: 'Maximum latency', unit: 'seconds', better: 'lower' },
  throughput_req_per_s: { name: 'Requests per second', unit: 'count', better: 'higher' },
  mean_images_per_request: { name: 'Mean images per request', unit: 'count' },
};
function percentage(v: number) {
  if (!Number.isFinite(v) || v < 0 || v > 1) throw new Error('Unexpected EgoDyn-Bench fraction');
  return Number((v * 100).toFixed(8));
}
function label(k: string) {
  const s = k.replace(/_/g,' ').replace(/^carla\b/, 'CARLA').replace(/^nuscenes\b/, 'nuScenes').replace(/macro f1/, 'macro-F1');
  return s.startsWith('nuScenes') ? s : s[0].toUpperCase() + s.slice(1);
}

// The repository also publishes one full report per run. These contain denominators,
// question F1 and source-specific consistency results omitted from the leaderboard.
// Pin them to the reviewed release and require exact agreement with its live rows.
const reports = 'a0c9c01a424cbeb5aa5471a6156354f21111436d/results/';
type Scores = { accuracy: number; balanced_acc: number; macro_f1: number; n: number };
type Rule = { n_applicable: number; n_violations: number; compliance: number };
type Consistency = {
  rate: number; wemcr: number; mean_compliance: number; rule_coverage: number;
  n_rules_triggered: number; n_rules_total: number; n_clips: number; n_evaluable: number;
  n_consistent: number; consistency_coverage: number; mean_violations: number;
  per_rule: Record<string, Rule>;
};
type Detail = {
  n_total: number; n_parsed: number; parsable_coverage: number; global: Scores; temporal: Scores;
  per_question: Record<string, Scores>; per_category: Record<string, Scores>;
  consistency: Consistency; per_source: Record<string, Scores & { consistency: Consistency }>;
};
async function details(run: string, row: Record<string, unknown>, metrics: Record<string, number>, stats: Record<string, BoardStat>) {
  const path = reports + run + '.json';
  const report = await fetchJson<Detail>('https://raw.githubusercontent.com/TUM-AVS/EgoDyn-Bench/' + path);
  function same(key: string, v: number) {
    if (!Number.isFinite(v) || row[key] !== v) throw new Error('EgoDyn-Bench detail mismatch for ' + run + ' ' + key);
  }
  function other(key: string, v: number, name: string, count = false, note?: string) {
    if (!Number.isFinite(v) || v < 0 || (count && !key.endsWith('mean_violations') && !Number.isInteger(v)))
      throw new Error('Invalid EgoDyn-Bench measure ' + key);
    if (Object.hasOwn(row, key)) {
      same(key, v);
      return;
    }
    metrics[key] = count ? v : percentage(v);
    stats[key] = { name, unit: count ? 'count' : '%', better: key.endsWith('violations') ? 'lower' : count ? undefined : 'higher', note };
  }
  function group(p: string, name: string, g: Scores) {
    same(p + 'accuracy', g.accuracy);
    same(p + 'balanced_acc', g.balanced_acc);
    if (p.startsWith('q_')) other(p + 'macro_f1', g.macro_f1, name + ' macro-F1');
    else same(p + 'macro_f1', g.macro_f1);
    if (p) other(p + 'n', g.n, name + ' parsed answers', true);
    else same('n_parsed', g.n);
  }
  function consistency(p: string, name: string, c: Consistency) {
    same(p + 'emcr', c.rate);
    same(p + 'mean_compliance', c.mean_compliance);
    if (c.n_rules_total !== 10 || Object.keys(c.per_rule).length !== c.n_rules_total)
      throw new Error('EgoDyn-Bench rules changed');
    other(p + 'n_rules_total', c.n_rules_total, name + 'Total rules', true);
    other(p + 'n_clips', c.n_clips, name + 'Clips with parsed answers', true);
    for (const k of ['wemcr', 'rule_coverage', 'n_rules_triggered', 'n_evaluable', 'n_consistent', 'consistency_coverage', 'mean_violations'] as const) {
      other(p + k, c[k], name + names[k], k.startsWith('n_') || k === 'mean_violations');
    }
    for (const [key, rule] of Object.entries(c.per_rule)) {
      const field = 'rule_' + key + '_';
      if (!Object.hasOwn(row, field + 'trigger')) throw new Error('Unknown EgoDyn-Bench rule ' + key);
      const title = name + label(key);
      other(p + field + 'trigger', rule.n_applicable, title + ' triggers', true);
      other(p + field + 'violations', rule.n_violations, title + ' violations', true);
      other(p + field + 'compliance', rule.compliance, title + ' compliance', false,
        'The evaluator reports 100% compliance when this rule never triggers.');
    }
  }
  same('n_total', report.n_total);
  same('n_parsed', report.n_parsed);
  same('parsable_coverage', report.parsable_coverage);
  group('', '', report.global);
  group('temporal_', 'Temporal', report.temporal);
  if (Object.keys(report.per_question).length !== 14 || Object.keys(report.per_category).length !== 2 ||
      Object.keys(report.per_source).sort().join(',') !== 'carla,nuscenes')
    throw new Error('EgoDyn-Bench breakdown changed');
  for (const [k, g] of Object.entries(report.per_category)) group('cat_' + k + '_', label(k), g);
  for (const [k, g] of Object.entries(report.per_question)) group('q_' + k + '_', label(k), g);
  consistency('', '', report.consistency);
  for (const [k, g] of Object.entries(report.per_source)) {
    group('src_' + k + '_', label(k), g);
    consistency('src_' + k + '_', label(k) + ' · ', g.consistency);
  }
  return 'https://github.com/TUM-AVS/EgoDyn-Bench/blob/' + path;
}

const board: Leaderboard = {
  benchmark: 'egodyn-bench',
  // The Tested models table explicitly maps this name to the Instruct checkpoint.
  aliases: { 'Qwen3-VL-8B': 'qwen3-vl-8b-instruct' },
  url: page + '#leaderboard-section',
  feed,
  terms: 'TUM-AVS releases leaderboard outputs under CC BY-NC-SA 4.0. The public project page supplies the names and ranking metric.',
  headline: 'Semantic balanced accuracy on all 14,000 questions, the default leaderboard ranking. Models use vision alone or vision with a trajectory.',
  async fetch() {
    const data = JSON.parse(await fetchText(feed));
    const html = await fetchText(page);
    if (!html.includes('Sorted by <strong>Semantic BAcc.') || !html.includes('14,000 QA pairs')) throw new Error('EgoDyn-Bench ranking changed');
    const published = html.match(/const RESULTS\s*=\s*\[([\s\S]*?)\];/)?.[1].split(/\r?\n/).filter(l => l.includes('model:')) ?? [];
    const parts: Record<string, BoardPart> = {}, stats: Record<string, BoardStat> = {};
    const rows: LeaderboardRow[] = [];
    for (const r of data) {
      if (!Object.hasOwn(trajectory,r.model) && !Object.hasOwn(vision,r.model)) continue;
      const model = trajectory[r.model] ?? vision[r.model];
      const input = trajectory[r.model] ? 'Vision + Traj.' : 'Vision';
      const lines = published.filter(l => l.includes('model: "' + model + '"') && l.includes('input: "' + input + '"'));
      if (lines.length !== 1 || r.n_total !== 14000) throw new Error('Missing or partial EgoDyn-Bench run: ' + r.model);
      const type = lines[0].match(/type: "(Open|Closed)"/)?.[1];
      const values = [...lines[0].matchAll(/\b(?:parse|acc|semBAcc|semF1|tmpAcc|tmpF1|wemcr|pcov):\s*([\d.]+)/g)].map(m => Number(m[1]));
      // The site displays temporal balanced accuracy rounded to three decimal places in several rows.
      if (!type || values.length !== fields.length || fields.some((k, i) =>
        k === 'temporal_balanced_acc' ? Math.abs(values[i]-r[k]) > 0.000501 : values[i] !== r[k])) throw new Error('EgoDyn-Bench site and data disagree: ' + r.model);
      const metrics: Record<string,number> = {};
      for (const [k, v] of Object.entries(r)) {
        if (['model', 'balanced_acc', 'inference_timing'].includes(k)) continue;
        if (typeof v !== 'number' || !Number.isFinite(v)) throw new Error('Invalid EgoDyn-Bench metric ' + k);
        const part = k.match(/^(cat|src|q)_(.+)_balanced_acc$/);
        if (part) {
          parts[k] = { name: label(part[2]), group: part[1] === 'q' ? 'Question' : part[1] === 'src' ? 'Source' : 'Category' };
          metrics[k] = percentage(v);
          continue;
        }
        const count = /^n_|_(trigger|violations)$/.test(k);
        if (!names[k] && !/^(?:cat|src|q|rule)_.+_(?:accuracy|macro_f1|emcr|compliance|trigger|violations)$/.test(k)) throw new Error('New EgoDyn-Bench field ' + k);
        stats[k] = { name: names[k] ?? label(k.replace(/^(?:cat|src|q)_/, '')), unit: count ? 'count' : '%',
          better: k.endsWith('violations') ? 'lower' : count ? undefined : 'higher',
          ...(k.startsWith('rule_') && k.endsWith('_compliance') ? { note: 'The evaluator reports 100% compliance when this rule never triggers.' } : {}) };
        metrics[k] = count ? v : percentage(v);
      }
      const { gpu, ...timing } = r.inference_timing ?? {};
      for (const [k,v] of Object.entries(timing)) {
        if (!timings[k] || typeof v !== 'number' || !Number.isFinite(v)) throw new Error('Unknown EgoDyn-Bench timing');
        stats[k] = timings[k];
        metrics[k] = v;
      }
      const link = await details(r.model, r, metrics, stats);
      rows.push({ link, model: guardRepoSnapshot(model.replace(' (Summary)', '')), open: type === 'Open', score: percentage(r.balanced_acc),
        setting: [input, model.endsWith('(Summary)') ? 'Summary' : '', gpu].filter(Boolean).join(' · '), metrics });
    }
    board.stats = stats;
    board.parts = parts;
    return checkedRows(rows, 20, 'EgoDyn-Bench');
  },
};
export default board;
