// The project lists the same o4-mini run in each tab. Its note specifies T=1.
// The site adds models, API costs and breakdowns. Keep the paper's extra uncapped measure.
import type { BoardPart, BoardStat, Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText, parseCsv } from '../lib/util.ts';

const root = 'https://cornell-zhang.github.io/heurigym/';
const directory = root + 'results/';
const o4 = 'GPT-o4-mini:high';
const snapshotDates: Record<string, string> = {
  "DeepSeek-R1": "2025-01-20",
  "DeepSeek-V3-0304": "2025-03-25",
  "GPT-o4-mini:high": "2025-04-16",
  "Gemini-2.5-Flash-0417": "2025-04-17",
  "Gemini-2.5-Pro-0506": "2025-05-06"
};
const temperatures = ['0', '0.5', '1'];
const overall = 'Model,Weighted_Yield,Weighted_Quality,Weighted_QYI,Cost';
const stages = ['Execution', 'Output generation', 'Validity'];
const problems: Record<string, string> = {
  operator_scheduling: 'Operator scheduling',
  technology_mapping: 'Technology mapping',
  global_routing: 'Global routing',
  egraph_extraction: 'E-graph extraction',
  intra_op_parallel: 'Intra-op parallelism',
  pedigree: 'Mendelian error detection',
  crew_pairing: 'Airline crew pairing',
  pickup_delivery_time_windows: 'Pickup and delivery with time windows',
  protein_sequence_design: 'Protein sequence design',
};
const parts: Record<string, BoardPart> = {};
const stats: Record<string, BoardStat> = {
  weightedYield: { name: 'Weighted yield', unit: 'index', better: 'higher' },
  weightedQuality: { name: 'Weighted quality', unit: 'index', better: 'higher' },
  uncappedWeightedQYI: { name: 'Uncapped weighted QYI', unit: 'index', better: 'higher', note: 'The original paper reports uncapped values in Tables 17–19.' },
  iterations: { name: 'Iterations', unit: 'count', note: 'The first nine models ran ten iterations. The next 21 ran five.' },
};
const dimensions = ['QYI', 'Yield', 'Quality'];
for (const [id, name] of Object.entries(problems)) {
  for (const measure of dimensions) parts[id + measure] = { name: name + ' · ' + measure, group: measure, unit: 'index', better: 'higher' };
}
const solveColumns: string[] = [];
for (const stage of [3, 2, 1]) for (const n of [10, 5, 1]) {
  solveColumns.push('solve@' + n + ' stage' + stage);
  stats['stage' + stage + 'Solve' + n] = { name: stages[stage - 1] + ' · solve@' + n, unit: 'score', better: 'higher',
    note: 'Fraction of test cases reaching this stage within ' + n + (n === 1 ? ' attempt.' : ' attempts.') };
}

// https://arxiv.org/html/2506.07972, Tables 17–19. Columns are yield, quality, capped and uncapped QYI.
// Only attach a paper supplement if all three corresponding live measures match at the paper's precision.
const paper: Record<string, number[]> = {
  'Claude-3.7-Sonnet/0': [0.5963, 0.4686, 0.5034, 0.5034],
  'DeepSeek-R1/0': [0.6972, 0.5775, 0.5498, 0.5553],
  'DeepSeek-V3-0304/0': [0.4587, 0.389, 0.3707, 0.3707],
  'Gemini-2.5-Flash-0417/0': [0.6606, 0.5281, 0.5682, 0.5753],
  'Gemini-2.5-Pro-0506/0': [0.6468, 0.67, 0.617, 0.6228],
  'LLaMA-3.3-70B-Instruct/0': [0.3394, 0.3521, 0.2951, 0.2953],
  'LLaMA-4-Maverick-17B-128E-Instruct/0': [0.3211, 0.3383, 0.2955, 0.2955],
  'Qwen3-235B-A22B/0': [0.445, 0.4513, 0.4355, 0.4423],
  'Claude-3.7-Sonnet/0.5': [0.6147, 0.6468, 0.5437, 0.5451],
  'DeepSeek-R1/0.5': [0.5138, 0.5751, 0.4743, 0.4812],
  'DeepSeek-V3-0304/0.5': [0.3716, 0.4645, 0.3322, 0.3322],
  'Gemini-2.5-Flash-0417/0.5': [0.4817, 0.57, 0.476, 0.4828],
  'Gemini-2.5-Pro-0506/0.5': [0.4817, 0.5609, 0.4767, 0.4789],
  'LLaMA-3.3-70B-Instruct/0.5': [0.3991, 0.4407, 0.4108, 0.4108],
  'LLaMA-4-Maverick-17B-128E-Instruct/0.5': [0.3349, 0.3712, 0.305, 0.3646],
  'Qwen3-235B-A22B/0.5': [0.4128, 0.4798, 0.4269, 0.4327],
  'Claude-3.7-Sonnet/1': [0.5138, 0.5924, 0.4828, 0.4841],
  'DeepSeek-R1/1': [0.5688, 0.5625, 0.5313, 0.5383],
  'DeepSeek-V3-0304/1': [0.4128, 0.4188, 0.3839, 0.3841],
  'GPT-o4-mini:high/1': [0.6927, 0.644, 0.6089, 0.6158],
  'Gemini-2.5-Flash-0417/1': [0.4771, 0.7688, 0.503, 0.5047],
  'Gemini-2.5-Pro-0506/1': [0.5229, 0.4893, 0.4921, 0.4981],
  'LLaMA-3.3-70B-Instruct/1': [0.3028, 0.3627, 0.2868, 0.2916],
  'LLaMA-4-Maverick-17B-128E-Instruct/1': [0.2982, 0.3271, 0.2667, 0.2672],
  'Qwen3-235B-A22B/1': [0.5459, 0.5228, 0.5294, 0.5364],
};

type Row = Record<string, string>;
function requireSource(condition: unknown, label: string): asserts condition {
  if (!condition) throw new Error('HeuriGym changed ' + label);
}
function number(text: string, cost = false) {
  const x = Number(text);
  requireSource(/^(?:0|[1-9]\d*)(?:\.\d+)?$/.test(text) && Number.isFinite(x) && (cost ? x > 0 : x <= 1), 'numeric value');
  return x;
}
async function table(file: string, header: string, multiple = false) {
  const raw = (await fetchText(directory + file + '.csv')).replace(/^\uFEFF/, '').trimEnd();
  const lines = raw.split(/\r?\n/);
  const columns = header.split(',').length;
  requireSource(lines[0] === header && lines.length > 1 && lines.slice(1).every(l => !l.includes('"') && l.split(',').length === columns), file + ' schema');
  const rows = parseCsv(raw);
  const seen = new Set<string>();
  for (const r of rows) {
    const key = JSON.stringify([r.Model, multiple ? r.Problem : null]);
    requireSource(r.Model.trim() && r.Model.trim() === r.Model && !seen.has(key), file + ' label');
    seen.add(key);
  }
  return rows;
}
const byModel = (rows: Row[]) => new Map(rows.map(row => [row.Model, row]));
const board: Leaderboard = {
  benchmark: 'heurigym',
  url: root + '#leaderboard',
  feed: directory + 'overall_qyi_t0.csv',
  terms: 'The authors publish aggregate result tables on their project site. The original paper lists CC BY 4.0.',
  headline: 'The leaderboard reports weighted Quality-Yield Index across nine problems. The original nine models ran ten iterations and the next 21 ran five. The default view supplies the problem and solve metrics. The project lists o4-mini once at temperature 1 in every view.',
  aliases: {
    'GPT-o4-mini:high': 'o4-mini',
    'DeepSeek-R1': 'deepseek-r1',
    // The site links the March release. Table 6 specifies deepseek-chat(0324).
    'DeepSeek-V3-0304': 'deepseek-v3-mar-2025',
    'Gemini-2.5-Flash-0417': 'gemini-2-5-flash-apr-2025',
    'Gemini-2.5-Pro-0506': 'gemini-2-5-pro-may-2025',
  },
  stats, headlineFromFeed: true, costPer: 'run',
  chart: {
    title: 'QYI vs. API Cost',
    x: { key: 'cost', label: 'Total API cost', unit: '$', better: 'lower', log: true },
    y: { key: 'score', label: 'Weighted QYI', unit: 'index', better: 'higher' },
    note: 'The site estimates the total for all nine problems from list prices and token counts. Models have different iteration budgets.',
  },
  async fetch() {
    const [tabs, details, summaries, info] = await Promise.all([
      Promise.all(temperatures.map(t => table('overall_qyi_t' + t, overall))),
      table('per_problem_qyi', 'Model,Problem,QYI,Yield,Quality', true),
      table('solve_metrics_summary', 'Model,' + solveColumns.join(',')),
      table('model_metadata', 'Model,URL,Release_Date,Company'),
    ]);
    const [base, mid, high] = tabs.map(byModel);
    const solve = byModel(summaries);
    const metadata = byModel(info);
    const p = Object.keys(problems);
    requireSource(base.size >= 30 && mid.size >= 9 && high.size >= 9 && details.length === base.size * p.length, 'result coverage');
    requireSource(solve.size === base.size && metadata.size === base.size, 'model coverage');
    for (const row of details) requireSource(base.has(row.Model) && Object.hasOwn(problems, row.Problem), 'problem set');
    requireSource(base.has(o4) && [mid, high].every(tab => JSON.stringify(tab.get(o4)) === JSON.stringify(base.get(o4))), 'shared o4-mini row');
    const out: LeaderboardRow[] = [];
    const matches = new Set<string>();
    for (const [i, tab] of tabs.entries()) for (const r of tab) {
      const model = r.Model;
      if (model === o4 && i !== 2) continue;
      const meta = metadata.get(model);
      const solved = solve.get(model);
      requireSource(meta && solved && base.has(model) && meta.Company.trim() && /^https:\/\//.test(meta.URL) && /^\d{4}-\d{2}-\d{2}$/.test(meta.Release_Date), 'model metadata');
      if (board.aliases?.[model]) requireSource(snapshotDates[model] === meta.Release_Date, 'snapshot identity');
      const score = number(r.Weighted_QYI);
      const metrics: Record<string, number> = { weightedYield: number(r.Weighted_Yield), weightedQuality: number(r.Weighted_Quality) };
      const key = model + '/' + temperatures[i];
      const published = paper[key];
      if (published) {
        requireSource([metrics.weightedYield, metrics.weightedQuality, score].every((v, j) => Math.abs(v - published[j]) <= 0.0000500001), 'paper alignment');
        metrics.uncappedWeightedQYI = published[3];
        matches.add(key);
      }
      const ten = solved['solve@10 stage3'] !== '';
      requireSource([1, 2, 3].every(s => (solved['solve@10 stage' + s] !== '') === ten), 'iteration budget');
      if (published) requireSource(ten, 'original protocol');
      if (published || i === 0) metrics.iterations = ten ? 10 : 5;
      // The site gives one default-view breakdown per model, including the single T=1 run for o4-mini.
      if (i === 0 || model === o4) {
        for (const row of details.filter(d => d.Model === model)) for (const m of dimensions) metrics[row.Problem + m] = number(row[m]);
        for (const stage of [1, 2, 3]) {
          let last = 0;
          for (const n of ten ? [1, 5, 10] : [1, 5]) {
            const v = number(solved['solve@' + n + ' stage' + stage]);
            requireSource(v >= last, 'solve order');
            metrics['stage' + stage + 'Solve' + n] = v;
            last = v;
          }
        }
      }
      out.push({ model, score, setting: 'Temperature ' + temperatures[i] + (model === o4 ? ' · high' : ''), cost: number(r.Cost, true), metrics });
    }
    requireSource(matches.size === Object.keys(paper).length, 'paper coverage');
    board.parts = parts;
    return out;
  },
};
export default board;
