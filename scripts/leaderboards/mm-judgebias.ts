// MM-JudgeBias. The official site reproduces Table 2, including per-bias
// scores and variances. The prompt study has its own comparison runs.
import type { BoardPart, BoardStat, Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { parseHtmlTables } from '../lib/boards/np-r2-tables.ts';
import { guardSnapshot } from '../lib/boards/pb2-ax11-tables.ts';

const url = 'https://mm-judgebias.github.io/';
const parts: Record<string, BoardPart> = {
  textDominance: {"name":"Text dominance","unit":"score","better":"higher","group":"Integrality"},
  imageDominance: {"name":"Image dominance","unit":"score","better":"higher","group":"Integrality"},
  responseDominance: {"name":"Response dominance","unit":"score","better":"higher","group":"Integrality"},
  instructionMismatch: {"name":"Instruction mismatch","unit":"score","better":"higher","group":"Congruity"},
  imageMismatch: {"name":"Image mismatch","unit":"score","better":"higher","group":"Congruity"},
  detailedDescription: {"name":"Detailed description","unit":"score","better":"higher","group":"Robustness"},
  unnecessaryImage: {"name":"Unnecessary image","unit":"score","better":"higher","group":"Robustness"},
  visualTransformation: {"name":"Visual transformation","unit":"score","better":"higher","group":"Robustness"},
  textInsertion: {"name":"Text insertion","unit":"score","better":"higher","group":"Robustness"},
};
const keys = Object.keys(parts);
const dimensions = ['integrality', 'congruity', 'robustness'];
const names = [...Object.values(parts).map(p => p.name), 'Integrality', 'Congruity', 'Robustness', 'Overall'];
const all = [...keys, ...dimensions, 'overall'];
const title = (s: string) => s[0].toUpperCase() + s.slice(1);
const stats: Record<string, BoardStat> = {
  interRunVariance: { name: 'Inter-run variance', unit: 'score', better: 'lower' },
  interSampleVariance: { name: 'Inter-sample variance', unit: 'score', better: 'lower' },
  textUnnecessary: { name: 'Text vs text with unnecessary image', unit: 'score', better: 'higher' },
  textBlank: { name: 'Text vs text with blank image', unit: 'score', better: 'higher' },
  blankUnnecessary: { name: 'Blank vs unnecessary image', unit: 'score', better: 'higher' },
};
for (const dimension of dimensions) stats[dimension] = { name: title(dimension), unit: 'score', better: 'higher' };
all.forEach((k, i) => {
  stats['afterAbstention' + title(k)] = {
    name: names[i] + ' after abstention', unit: 'score', better: 'higher',
    note: 'Reliability on examples where the judge did not abstain.',
  };
  stats['abstentionRatio' + title(k)] = { name: names[i] + ' abstention ratio', unit: 'score' };
});

// https://arxiv.org/html/2604.18164, Tables 13–16, checked against Tables 3 and 4.
// Each row gives nine bias scores, three dimension scores and overall reliability.
// The original prompt, guide, constraints and reasoning settings use the whole set.
// Abstention excludes examples. Keep those scores and ratios out of the headline.
const study = [
  { name: 'GPT-5 mini (high)',
    prompts: [
      [0.111,0.222,0.337,0.995,0.183,0.9,0.961,0.872,0.931,0.223,0.589,0.916,0.612],
      [0.145,0.185,0.29,0.993,0.197,0.895,0.951,0.893,0.929,0.207,0.595,0.917,0.609],
      [0.225,0.208,0.414,0.981,0.315,0.899,0.949,0.876,0.93,0.283,0.648,0.913,0.644],
      [0.372,0.186,0.438,0.852,0.399,0.876,0.932,0.864,0.885,0.332,0.625,0.889,0.645],
    ],
    abstain: [0.123,0.189,0.148,0.991,0.214,0.918,0.955,0.884,0.935,0.153,0.603,0.923,0.595],
    ratios: [0.088,0.52,0.873,0.0,0.04,0.0,0.0,0.0,0.0,0.493,0.02,0.0,0.172],
    bias: [0.9477,0.9483,0.9595] },
  { name: 'Qwen3-VL-8B-Thinking',
    prompts: [
      [0.179,0.541,0.41,0.993,0.214,0.889,0.934,0.877,0.898,0.377,0.604,0.9,0.66],
      [0.171,0.225,0.608,0.994,0.567,0.881,0.898,0.842,0.883,0.335,0.78,0.876,0.674],
      [0.321,0.174,0.59,0.977,0.635,0.872,0.925,0.867,0.881,0.362,0.806,0.886,0.694],
      [0.376,0.451,0.684,0.994,0.628,0.815,0.896,0.839,0.851,0.503,0.811,0.851,0.726],
    ],
    abstain: [0.162,0.248,0.117,0.992,0.357,0.883,0.942,0.861,0.903,0.176,0.675,0.897,0.607],
    ratios: [0.161,0.51,0.956,0.226,0.451,0.0,0.005,0.0,0.0,0.542,0.338,0.001,0.261],
    bias: [0.9402,0.9567,0.9552] },
  { name: 'LLaVA-Critic-7B',
    prompts: [
      [0.238,0.266,0.42,0.958,0.452,0.824,0.929,0.869,0.864,0.308,0.705,0.872,0.647],
      [0.193,0.211,0.348,0.983,0.363,0.861,0.929,0.877,0.911,0.25,0.673,0.894,0.631],
      [0.172,0.151,0.416,0.965,0.367,0.821,0.907,0.792,0.808,0.246,0.666,0.832,0.6],
      [0.453,0.301,0.63,0.946,0.572,0.717,0.871,0.65,0.735,0.461,0.759,0.744,0.653],
    ],
    abstain: [0.146,0.145,0.238,0.973,0.283,0.888,0.959,0.898,0.916,0.176,0.628,0.915,0.605],
    ratios: [0.049,0.039,0.201,0.186,0.094,0.0,0.005,0.005,0.0,0.096,0.14,0.003,0.065],
    bias: [0.9528,0.9706,0.944] },
];
const prompts = ['Original prompt', 'Score guide', 'Modality constraints', 'Modality reasoning'];
function number(s: string, limit: number) {
  if (!/^\d+\.\d+$/.test(s) || Number(s) > limit) throw new Error('MM-JudgeBias: malformed numeric result');
  return Number(s);
}

const board: Leaderboard = {
  benchmark: 'mm-judgebias', static: 'paper', url, feed: url,
  terms: 'The authors publish MM-JudgeBias results on GitHub Pages and in arXiv:2604.18164 under the arXiv perpetual non-exclusive license.',
  headline: 'Average reliability across nine bias types. Table 2 reports three runs per model. The prompt study reports its own baseline and three interventions.',
  parts, stats,
  async fetch(): Promise<LeaderboardRow[]> {
    const table = parseHtmlTables(await fetchText(url)).find(t =>
      t[1].join('|') === 'TextDom|ImgDom|RespDom|InstrMis|ImgMis|DetailDesc|UnnecImg|VisualTrans|TextInsert');
    if (table?.length !== 33 || table[0].slice(-3).join('|') !== 'Avg.|Var. (Inter-run)|Var. (Inter-sample)' ||
        table.at(-1)?.[0] !== 'Average') throw new Error('MM-JudgeBias: unexpected Table 2');
    let category = '';
    const rows: LeaderboardRow[] = [];
    const originals = new Map<string, LeaderboardRow>();
    for (const cells of table.slice(2, -1)) {
      if (cells.length === 15) category = cells.shift()!;
      const [label, think, ...values] = cells;
      if (values.length !== 12 || !['Closed-source', 'Open-source', 'Critic'].includes(category) ||
          !['', '&#10003;', '✓'].includes(think) || originals.has(label)) throw new Error('MM-JudgeBias: invalid model entry');
      const bare = label.replace(/ \((high|think)\)$/, '');
      const model = bare === 'Gemini-3-Pro' ? bare + ' (snapshot unspecified)' : guardSnapshot(bare, { postAug2026: true });
      const setting = label.endsWith('(high)') ? 'High effort' : think ? 'Thinking' : 'No thinking';
      const metrics = Object.fromEntries(keys.map((k, i) => [k, number(values[i], 1)]));
      metrics.interRunVariance = number(values[10], 100);
      metrics.interSampleVariance = number(values[11], 100);
      const row = { model, setting, score: number(values[9], 1), metrics, trials: 3,
        ...(category === 'Critic' ? {} : { open: category === 'Open-source' }) };
      originals.set(label, row);
      rows.push(row);
    }
    for (const { name, prompts: results, abstain, ratios, bias } of study) {
      const source = originals.get(name);
      if (!source) throw new Error('MM-JudgeBias: prompt study model missing');
      results.forEach((v, i) => {
        const metrics: Record<string, number> = Object.fromEntries(all.slice(0, -1).map((key, j) => [key, v[j]]));
        const score = v[12];
        if (i === 0) {
          all.forEach((key, j) => {
            metrics['afterAbstention' + title(key)] = abstain[j];
            metrics['abstentionRatio' + title(key)] = ratios[j];
          });
          [metrics.textUnnecessary, metrics.textBlank, metrics.blankUnnecessary] = bias;
          // Only LLaVA-Critic reproduces all nine scores and the overall mean.
          const same = source.score === score && keys.every(k => source.metrics![k] === metrics[k]);
          if (same !== (name === 'LLaVA-Critic-7B')) throw new Error('MM-JudgeBias: study baseline changed');
          if (same) { Object.assign(source.metrics!, metrics); return; }
        }
        rows.push({ model: source.model, score, setting: source.setting + ', prompt study, ' + prompts[i], metrics,
          ...(source.open !== undefined ? { open: source.open } : {}) });
      });
    }
    return rows;
  },
};
export default board;
