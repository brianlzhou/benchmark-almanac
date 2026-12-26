// OpenNLI 0.3.6. The Space's applyScore() replaces only the headline with calibrated Brier skill.
// The category and dataset columns still show accuracy. A board update date is not a model run date.
import { isDeepStrictEqual } from 'node:util';
import type { MeasureColumn, MeasureRow, MeasureTable, MeasureTables } from '../../src/lib/measure-tables.ts';
import { fetchText } from '../lib/util.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const ID = 'open-nli-leaderboard';
const SPACE = 'https://huggingface.co/spaces/dleemiller/open-nli-leaderboard';
const FEED = SPACE + '/raw/main/data/board.json';

// Membership matters even when the total stays the same. See the dataset card's v0.3 and v0.3.1 changes.
export const openNliSets = {
  nli: 'mnli mnli_mismatched snli anli_r1 anli_r2 anli_r3 wanli lingnli glue_diagnostic sick scitail paws cot_nli',
  reasoning: 'hans med nan_nli conjnli nope_adv fol control monli_synth negation_nli',
  grounding: 'vitaminc dialfact ragtruth wice docnli pubhealth healthver scifact findver q2 fever_nli',
  summarization: 'frank_sent seahorse tofueval factcc newsllm mnbm summeval',
  domain: 'nli4ct_v2 sdoh_nli bionli scientsbank beetle legal_domain contractnli_a contractnli_b vast zs_meta fin_topics crossingguard_v1 zs_heldout',
};
type Category = keyof typeof openNliSets;
type Values = Record<string, number>;
type Series = { overall: number; cats: Values; sets: Values };
type Skill = Series & { raw_overall: number; temperature: number };
interface Model extends Series {
  id: string;
  name: string;
  org: string;
  params: number;
  params_approx: boolean;
  throughput: number;
  throughput_long: number;
  throughput_shared_n?: number;
  speed_bs: number;
  skill: Skill;
  brier_skill: Skill;
  acc_skill: Series;
  auroc: Series;
  dataset_mean: number;
  calibration: {
    ece: number;
    ece_raw: number;
    temperature: number;
    ece_cats: Values;
    ece_sets: Values;
    bins: { bin: number; n: number; share: number; conf: number; acc: number }[];
  };
  contaminated: Record<string, { raw: number; imputed: number; used: number }>;
}
interface Feed {
  edition: string;
  updated: string;
  skill_method: string;
  speed_method: string;
  contamination_rule: string;
  n_sets: number;
  dropped_sets: string[];
  categories: { key: Category; name: string; sets: string[] }[];
  set_names: Record<string, string>;
  chance: Values;
  models: Model[];
}

function check(ok: unknown, field: string): asserts ok {
  if (!ok) throw new Error('OpenNLI: review ' + field);
}
function numeric(v: number, low = 0, high = 1) {
  check(Number.isFinite(v) && v >= low && v <= high, 'numeric value ' + v);
  return v;
}
function count(v: number) {
  check(Number.isSafeInteger(v) && v > 0, 'positive count');
  return v;
}
// Shift the decimal point exactly once. Keeping binary multiplication noise would change stored hundredths.
function points(v: number, low = 0) {
  const [mantissa, exponent = '0'] = String(numeric(v, low)).split('e');
  return Number(mantissa + 'e' + (Number(exponent) + 2));
}
function keys(x: Record<string, unknown>, expected: string[]) {
  check(x && isDeepStrictEqual(Object.keys(x).sort(), [...expected].sort()), 'metric coverage');
}

const categoryNames = { nli: 'NLI', reasoning: 'Reasoning', grounding: 'Grounding', summarization: 'Summarization', domain: 'Domain' };
const breakdown: MeasureColumn[] = [
  { name: 'Accuracy', definition: 'Accuracy used for scoring after the publisher’s contamination check.', unit: '%', better: 'higher', kind: 'score' },
  { name: 'Skill Index', definition: 'Brier skill at the fitted temperature, scaled by 100.', unit: 'index', better: 'higher', kind: 'score' },
  { name: 'Accuracy skill', definition: 'Chance-corrected accuracy skill, scaled by 100.', unit: 'index', better: 'higher', kind: 'score' },
  { name: 'AUROC skill', definition: 'The publisher’s AUROC skill, scaled by 100. Values can be negative.', unit: 'index', better: 'higher', kind: 'score' },
  { name: 'ECE', definition: 'Expected calibration error at the fitted temperature, where reported.', unit: 'score', better: 'lower', kind: 'stat' },
];

export function openNliSnapshot(body: string, retrieved: string): { rows: LeaderboardRow[]; tables: MeasureTables } {
  const d: Feed = JSON.parse(body);
  // The publisher changed the weights of AbsoluteZero-v2-l and -xl in 0.3.4 and 0.3.5.
  // The scoring rules and all 53 datasets match the pooled 0.3.2 edition.
  check(d.edition === '0.3.6' && d.skill_method === 'brier_calibrated' &&
    d.speed_method === 'speedtest.py v2: pre-tokenized forward pass, bs 128 (halved on OOM), median of 5 timed rounds, ' +
      'idle GPU (short = MNLI pairs); decision models: same rows and batch size, ' +
      'request rendering + tokenization untimed, vendor\'s own batched path' &&
    d.contamination_rule === 'flagged cells: min(raw, mean(z-score, kNN-3) imputation from clean cells); sets with < 8 clean models dropped', 'edition or method');
  check(/^\d{4}-\d\d-\d\d$/.test(d.updated) && d.updated >= '2026-12-26' && new Date(d.updated).toISOString().startsWith(d.updated), 'update date');
  check(d.n_sets === 53 && d.dropped_sets.length === 0 && d.categories.length === 5 && d.models.length >= 59, 'edition coverage');
  const categoryKeys = Object.keys(openNliSets);
  const setKeys = Object.values(openNliSets).flatMap(v => v.split(' '));
  check(isDeepStrictEqual(d.categories.map(c => c.key).sort(), [...categoryKeys].sort()), 'categories');
  for (const c of d.categories) {
    check(c.name === categoryNames[c.key] && isDeepStrictEqual([...c.sets].sort(), openNliSets[c.key].split(' ').sort()), 'category ' + c.key);
  }
  keys(d.set_names, setKeys);
  keys(d.chance, setKeys);
  const tables: MeasureTable[] = [];
  function table(key: string, title: string, locator: string, columns: MeasureColumn[]): MeasureRow[] {
    const rows: MeasureRow[] = [];
    tables.push({ key, title, source: FEED, locator, retrieved, displayDecimals: 4,
      condition: 'OpenNLI v' + d.edition + ', updated ' + d.updated + '. The publisher identifies models by repository ID.', columns, rows });
    return rows;
  }
  const categories = table('opennli-categories', 'Category scores', 'models[].cats, skill.cats, acc_skill.cats, auroc.cats and calibration.ece_cats', breakdown);
  const datasets = new Map(d.categories.map(c => [c.key, table('opennli-' + c.key, c.name + ' datasets',
    'categories[' + c.key + '].sets and models[].sets, skill.sets, acc_skill.sets, auroc.sets and calibration.ece_sets', [
      ...breakdown, { name: 'Chance', definition: 'The published chance baseline for the dataset.', unit: '%', better: null, kind: 'stat' },
    ])]));
  const bins = table('opennli-reliability', 'Reliability by confidence bin', 'models[].calibration.bins', [
    { name: 'Rows', definition: 'Predictions in the bin.', unit: 'count', better: null, kind: 'stat' },
    { name: 'Share', definition: 'Share of predictions in the bin.', unit: '%', better: null, kind: 'stat' },
    { name: 'Confidence', definition: 'Mean confidence in the bin.', unit: '%', better: null, kind: 'stat' },
    { name: 'Accuracy', definition: 'Observed accuracy in the bin.', unit: '%', better: null, kind: 'stat' },
  ]);
  const flagged = table('opennli-contamination', 'Accuracy on flagged datasets', 'models[].contaminated, keyed by dataset', [
    { name: 'Raw', definition: 'Accuracy before adjustment.', unit: '%', better: null, kind: 'stat' },
    { name: 'Imputed', definition: 'The publisher’s estimate from other datasets.', unit: '%', better: null, kind: 'stat' },
    { name: 'Scored', definition: 'The lower of raw and imputed accuracy.', unit: '%', better: null, kind: 'stat' },
  ]);
  const rows: LeaderboardRow[] = [];
  const ids = new Set<string>();
  let shared = 0;
  for (const m of d.models) {
    const cal = m.calibration;
    check(/^[\w.-]+\/[\w.-]+$/.test(m.id) && m.id === m.org + '/' + m.name && !ids.has(m.id), 'model identity');
    ids.add(m.id);
    check(m.params_approx === false && isDeepStrictEqual(m.skill, m.brier_skill) && m.skill.temperature === cal.temperature, m.id + ' calibration');
    for (const series of [m, m.skill, m.acc_skill, m.auroc]) {
      keys(series.cats, categoryKeys);
      keys(series.sets, setKeys);
    }
    keys(cal.ece_cats, categoryKeys);
    keys(cal.ece_sets, setKeys.filter(k => !Object.hasOwn(m.contaminated, k)));
    const metrics: Values = {};
    for (const c of d.categories) {
      const key = c.key;
      metrics[key] = points(m.cats[key]);
      categories.push({ label: m.id, setting: c.name, values: [
        metrics[key], points(m.skill.cats[key], -1), points(m.acc_skill.cats[key], -1), points(m.auroc.cats[key], -1), numeric(cal.ece_cats[key]),
      ] });
      for (const k of c.sets) {
        const setting = d.set_names[k];
        check(typeof setting === 'string' && setting.trim(), 'dataset name');
        datasets.get(key)!.push({ label: m.id, setting, values: [
          points(m.sets[k]), points(m.skill.sets[k], -1), points(m.acc_skill.sets[k], -1), points(m.auroc.sets[k], -1),
          Object.hasOwn(m.contaminated, k) ? null : numeric(cal.ece_sets[k]), points(d.chance[k]),
        ] });
      }
    }
    const seenBins = new Set<number>();
    for (const b of cal.bins) {
      check(Number.isSafeInteger(b.bin) && b.bin >= 0 && !seenBins.has(b.bin), 'reliability bin');
      seenBins.add(b.bin);
      bins.push({ label: m.id, setting: 'Bin ' + b.bin, values: [count(b.n), points(b.share), points(b.conf), points(b.acc)] });
    }
    check(seenBins.size > 0, m.id + ' calibration bins');
    for (const [k, v] of Object.entries(m.contaminated)) {
      check(setKeys.includes(k) && m.sets[k] === v.used && v.used === Math.min(v.raw, v.imputed), 'contamination adjustment');
      flagged.push({ label: m.id, setting: d.set_names[k], values: [points(v.raw), points(v.imputed), points(v.used)] });
    }
    Object.assign(metrics, {
      categoryMeanAcc: points(m.overall), datasetMeanAcc: points(m.dataset_mean), accSkill: points(m.acc_skill.overall, -1),
      auroc: points(m.auroc.overall, -1), throughput: numeric(m.throughput, Number.MIN_VALUE, Infinity),
      throughputLong: numeric(m.throughput_long, Number.MIN_VALUE, Infinity), ece: numeric(cal.ece), eceRaw: numeric(cal.ece_raw),
      rawBrierSkill: points(m.skill.raw_overall, -Infinity), temperature: numeric(cal.temperature, Number.MIN_VALUE, Infinity),
      speedBatchSize: count(m.speed_bs), parameterCount: count(m.params),
    });
    if (m.throughput_shared_n !== undefined) {
      check(m.throughput_shared_n >= 2, 'shared throughput count');
      metrics.throughputSharedN = count(m.throughput_shared_n);
      shared++;
    }
    rows.push({
      model: m.id, score: points(m.skill.overall, -1), preserveSourceNumbers: true,
      params: +(m.params / 1e9).toFixed(4), submitter: m.org, link: 'https://huggingface.co/' + m.id, metrics,
    });
  }
  // Two backbone groups each report two contributing measurements across three models.
  check(shared >= 44 && flagged.length >= 24, 'shared measurements or contamination coverage');
  return { rows, tables: { [ID]: tables } };
}

const board: Leaderboard = {
  benchmark: ID,
  url: SPACE,
  feed: FEED,
  terms: 'Public Hugging Face Space leaderboard published by dleemiller.',
  chart: {
    title: 'Skill Index versus throughput',
    x: { key: 'throughput', label: 'Throughput (pairs/s)', unit: 'pairs/s', better: 'higher', log: true },
    y: { key: 'score', label: 'Skill Index', unit: 'index', better: 'higher' },
    note: 'Models with the same backbone can share a throughput estimate.',
  },
  parts: Object.fromEntries(Object.entries(categoryNames).map(([k, name]) => [k, { name, unit: '%', better: 'higher' as const }])),
  stats: {
    categoryMeanAcc: { name: 'Category mean accuracy', unit: '%', better: 'higher', note: 'Mean accuracy across the five equally weighted categories.' },
    datasetMeanAcc: { name: 'Dataset mean accuracy', unit: '%', better: 'higher', note: 'Mean accuracy across all 53 datasets.' },
    accSkill: { name: 'Accuracy skill', unit: 'index', better: 'higher', note: 'Chance-corrected accuracy skill across categories, scaled by 100.' },
    auroc: { name: 'AUROC skill', unit: 'index', better: 'higher', note: 'The publisher’s AUROC skill across categories, scaled by 100.' },
    throughput: { name: 'Throughput', better: 'higher', note: 'Short pairs per second on one GPU, excluding tokenization.' },
    throughputLong: { name: 'Long-pair throughput', better: 'higher', note: 'Long pairs per second on one GPU, excluding tokenization.' },
    throughputSharedN: { name: 'Shared throughput measurements', unit: 'count', note: 'Measurements in the mean throughput for a shared backbone, where the board reports a count.' },
    speedBatchSize: { name: 'Throughput batch size', unit: 'count', note: 'Number of pairs in a batch during speed testing.' },
    parameterCount: { name: 'Parameters', unit: 'count', note: 'Exact parameter count reported by OpenNLI.' },
    temperature: { name: 'Calibration temperature', unit: 'score', note: 'Temperature fitted on the public calibration set.' },
    rawBrierSkill: { name: 'Skill Index before calibration', unit: 'index', better: 'higher', note: 'Brier skill at the model’s original temperature, scaled by 100.' },
    ece: { name: 'Calibration error (ECE)', unit: 'score', better: 'lower', note: 'Expected calibration error at the fitted temperature.' },
    eceRaw: { name: 'Raw calibration error', unit: 'score', better: 'lower', note: 'Expected calibration error before temperature scaling.' },
  },
  async fetchWithTables(_resolve, retrieved) {
    return openNliSnapshot(await fetchText(FEED), retrieved);
  },
  async fetch() {
    return openNliSnapshot(await fetchText(FEED), '').rows;
  },
};

export default board;
