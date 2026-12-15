// ELLIPSE test split. Both projects give overall QWK on the 2,571 essays.
// The trait means, zero-shot subset and post-hoc CNN adjustment are separate evaluations.
import { createHash } from 'node:crypto';
import type { BoardPart, BoardStat, Leaderboard, LeaderboardRow } from './types.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';
import { numberIn } from '../lib/boards/doi-source-table.ts';
import { fetchText, parseCsv } from '../lib/util.ts';

const audit = 'eljandoubi/score-audit';
const auditRef = 'dc9ccec53e16ea4931ae2bc2161b9ed0671ab6e5';
const scorer = 'Shreyashsalv2/writing-proficiency-scorer';
const scorerRef = 'e8eafc078365af3e40173ab2b9b55065534144c6';
const base = 'https://raw.githubusercontent.com/' + audit + '/' + auditRef + '/results/';
const feed = base + 'agreement_test.csv';
const writing = {
  name: 'Writing Proficiency Scorer',
  url: 'https://github.com/' + scorer + '/blob/' + scorerRef + '/README.md#results-on-the-test-set-2571-essays',
  feed: 'https://raw.githubusercontent.com/' + scorer + '/' + scorerRef + '/results/results.json',
  terms: 'The project publishes aggregate test results and evaluation code in its public GitHub repository.',
};
const traits = ['Cohesion', 'Syntax', 'Vocabulary', 'Phraseology', 'Grammar', 'Conventions'];
const groups = [
  ['gender', 'Male', 'male'],
  ['gender', 'Female', 'female'],
  ['race_ethnicity', 'Hispanic/Latino', 'hispanic'],
  ['race_ethnicity', 'Asian/Pacific Islander', 'asianPi'],
  ['race_ethnicity', 'Black/African American', 'black'],
  ['race_ethnicity', 'White', 'white'],
  ['SES', 'Economically disadvantaged', 'disadvantaged'],
  ['SES', 'Not economically disadvantaged', 'notDisadvantaged'],
] as const;
const parts: Record<string, BoardPart> = {};
const stats: Record<string, BoardStat> = {
  n: { name: 'Test essays', unit: 'count' },
  qwk_single: { name: 'Mean QWK against one rater at a time', unit: 'score', better: 'higher' },
  qwk_single_low: { name: 'Single-rater QWK, lower 95% bound', unit: 'score' },
  qwk_single_high: { name: 'Single-rater QWK, upper 95% bound', unit: 'score' },
  qwk_humans: { name: 'QWK between human raters on the test split', unit: 'score' },
  loss: { name: 'QWK lost by replacing one rater', unit: 'score', better: 'lower' },
  loss_low: { name: 'QWK loss, lower 95% bound', unit: 'score' },
  loss_high: { name: 'QWK loss, upper 95% bound', unit: 'score' },
  exact: { name: 'Exact agreement after rounding (fraction)', unit: 'score', better: 'higher' },
  within_half: { name: 'Within half a point (fraction)', unit: 'score', better: 'higher' },
  pearson: { name: 'Pearson correlation with overall grade', unit: 'score', better: 'higher' },
  icc: { name: 'Intraclass correlation, ICC(2,1)', unit: 'score', better: 'higher' },
  mae: { name: 'Mean absolute error', unit: 'score', better: 'lower' },
  bias: { name: 'Mean prediction minus rater mean', unit: 'score' },
  smd: { name: 'Standardized mean difference', unit: 'score' },
  meets_qwk: { name: 'Single-rater QWK at least 0.70 (1 if true)', unit: 'score' },
  meets_loss: { name: 'QWK loss at most 0.10 (1 if true)', unit: 'score' },
  meets_smd: { name: 'Absolute standardized difference at most 0.15 (1 if true)', unit: 'score' },
  lower: { name: 'Bland–Altman lower limit of agreement', unit: 'score' },
  upper: { name: 'Bland–Altman upper limit of agreement', unit: 'score' },
  slope: { name: 'Bland–Altman proportional bias slope', unit: 'score' },
  slope_p: { name: 'Slope p-value', unit: 'score', note: 'The study rounds the p-values to four decimal places.' },
  rmse: { name: 'Overall grade RMSE', unit: 'score', better: 'lower' },
  mcrmse_traits: { name: 'Mean RMSE across six traits', unit: 'score', better: 'lower' },
  mean_qwk_traits: { name: 'Mean QWK across six traits', unit: 'score', better: 'higher' },
  ridgeAlpha: { name: 'Ridge penalty selected by cross-validation', unit: 'score' },
  lengthHuman: { name: 'Pearson correlation of log length with human grade', unit: 'score' },
  lengthRidge: { name: 'Pearson correlation of log length with ridge prediction', unit: 'score' },
};
for (const trait of traits) {
  stats[trait + 'Qwk'] = { name: trait + ' QWK', unit: 'score', better: 'higher' };
  stats[trait + 'Rmse'] = { name: trait + ' RMSE', unit: 'score', better: 'lower' };
  stats[trait + 'Pearson'] = { name: trait + ' Pearson correlation', unit: 'score', better: 'higher' };
}
const groupFields = {
  n: 'essays', human_mean: 'mean human grade', model_mean: 'mean prediction',
  mean_diff: 'mean difference', smd: 'standardized mean difference',
};
for (const [attribute, name, key] of groups) {
  parts[key] = { name, group: { gender: 'Gender', race_ethnicity: 'Race and ethnicity', SES: 'Economic status' }[attribute] };
  for (const [field, label] of Object.entries(groupFields)) {
    stats[key + '_' + field] = { name: name + ', ' + label, unit: field === 'n' ? 'count' : 'score' };
  }
}

async function snapshot(url: string, sha: string): Promise<string> {
  const body = await fetchText(url);
  if (createHash('sha256').update(body).digest('hex') !== sha) throw new Error('ELLIPSE results changed at ' + url);
  return body;
}

async function auditRows(): Promise<LeaderboardRow[]> {
  const results = parseCsv(await snapshot(feed, 'f7843e8ba9b2862b60bccc097b4114bad18850e09c31edc465e57e1d433d57ef'));
  const limits = parseCsv(await snapshot(base + 'bland_altman.csv', 'c8b8bff1f959d085298a2a6e22b1012aabbe09364610ed7815ee643f7ab44dc5'));
  const systems: Record<string, [string, string]> = {
    'surface-gbm': ['Surface-feature gradient boosting', 'Length, vocabulary and punctuation features'],
    'tfidf-ridge': ['Word and character TF-IDF ridge', 'Word 1–2 grams and character 2–5 grams'],
    'qwen0.5b ridge': ['Qwen2.5-0.5B-Instruct + ridge regression', 'Frozen layers 6, 12, 18 and 24, 640 tokens'],
  };
  // A fixed training mean gives every essay the same score.
  return results.filter(r => r.scorer !== 'mean').map(r => {
    const ba = limits.find(l => l.scorer === r.scorer);
    if (!systems[r.scorer] || r.n !== '2571' || !ba || ba.bias !== r.bias) throw new Error('Incomplete ELLIPSE run');
    const [model, setting] = systems[r.scorer];
    const metrics: Record<string, number> = {};
    for (const [key, value] of Object.entries(r)) {
      if (['scorer', 'qwk_mean', 'qwk_mean_low', 'qwk_mean_high'].includes(key)) continue;
      metrics[key] = value === 'True' ? 1 : value === 'False' ? 0 : numberIn(value);
    }
    for (const key of ['lower', 'upper', 'slope', 'slope_p']) metrics[key] = numberIn(ba[key]);
    return {
      model, setting, score: numberIn(r.qwk_mean), low: numberIn(r.qwk_mean_low), high: numberIn(r.qwk_mean_high),
      submitter: 'scoreaudit', link: feed, metrics,
    };
  });
}

interface WritingReport {
  data: { test_essays: number; train_essays: number };
  targets: string[];
  models: Record<string, {
    per_target: Record<string, { rmse: number; qwk: number; r: number }>;
    mcrmse_traits: number;
    mean_qwk_traits: number;
  }>;
  tfidf_ridge_alpha: number;
  length_check: Record<string, number>;
  fairness_overall: Record<string, { tfidf_ridge: Array<{ group: string; qwk: number } & Record<keyof typeof groupFields, number>> }>;
}

async function writingRows(): Promise<LeaderboardRow[]> {
  const report: WritingReport = JSON.parse(await snapshot(writing.feed, '3a64e9ad042be9c98d827fea8acf064482eb072cac144ade1e85203de9208254'));
  if (report.data.test_essays !== 2571 || report.data.train_essays !== 3911 ||
      report.targets.join('|') !== ['Overall', ...traits].join('|')) throw new Error('Unexpected ELLIPSE split');
  // README lines 46–47 disclose a test-informed shift for the CNN. Keep the two fitted baselines.
  return ['length_only', 'tfidf_ridge'].map(key => {
    const row = report.models[key];
    const grade = row.per_target.Overall;
    const metrics: Record<string, number> = {
      n: report.data.test_essays, rmse: grade.rmse, pearson: grade.r,
      mcrmse_traits: row.mcrmse_traits, mean_qwk_traits: row.mean_qwk_traits,
      lengthHuman: report.length_check.r_log_length_human_overall,
    };
    for (const trait of traits) {
      const t = row.per_target[trait];
      metrics[trait + 'Qwk'] = t.qwk;
      metrics[trait + 'Rmse'] = t.rmse;
      metrics[trait + 'Pearson'] = t.r;
    }
    if (key === 'tfidf_ridge') {
      metrics.ridgeAlpha = report.tfidf_ridge_alpha;
      metrics.lengthRidge = report.length_check.r_log_length_ridge_overall;
      for (const [column, name, part] of groups) {
        const item = report.fairness_overall[column].tfidf_ridge.find(x => x.group === name);
        if (!item) throw new Error('Missing ELLIPSE subgroup ' + name);
        metrics[part] = item.qwk;
        for (const field of Object.keys(groupFields) as (keyof typeof groupFields)[]) {
          metrics[part + '_' + field] = item[field];
        }
      }
    }
    if (!Object.values(metrics).every(Number.isFinite)) throw new Error('Incomplete ELLIPSE measurements');
    return {
      model: key === 'tfidf_ridge' ? 'Word TF-IDF ridge' : 'Essay length regression',
      setting: key === 'tfidf_ridge' ? 'Word 1–2 grams, five-fold penalty selection' : 'Log token count, linear regression',
      score: grade.qwk, metrics, source: 'wps', submitter: writing.name, link: writing.feed,
    };
  });
}

export default {
  benchmark: 'ellipse-holistic-essay-scoring',
  url: 'https://github.com/' + audit + '/blob/' + auditRef + '/results/SUMMARY.md#agreement-on-the-test-split',
  feed,
  host: 'scoreaudit',
  sources: { wps: writing },
  static: 'paper',
  terms: 'The two projects publish their test results as aggregate CSV and JSON tables in public GitHub repositories.',
  headline: 'Quadratic weighted kappa compares overall proficiency scores with the mean of two human ratings on all 2,571 test essays. Both evaluations round to half points. At ties, scoreaudit rounds to even and Writing Proficiency Scorer rounds up.',
  parts,
  stats,
  async fetch() {
    return checked([...(await auditRows()), ...(await writingRows())], 5);
  },
} satisfies Leaderboard;
