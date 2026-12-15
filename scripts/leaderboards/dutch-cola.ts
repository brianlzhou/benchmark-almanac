// EuroEval reports a pair of scores for Dutch CoLA. The data feed also
// contains unrelated Dutch tasks and separate counts for each task.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText, parseCsv } from '../lib/util.ts';

const feed = 'https://euroeval.com/leaderboards-csv/dutch_all_models.csv';
const pair = /^(-?\d+(?:\.\d+)?)(?:\s*±\s*(\d+(?:\.\d+)?))?\s*\/\s*(\d+(?:\.\d+)?)(?:\s*±\s*(\d+(?:\.\d+)?))?$/;

function count(s: string, label: string) {
  if (!/^\d+(?:\.0+)?$/.test(s) || !Number.isSafeInteger(Number(s))) {
    throw new Error('Invalid Dutch CoLA ' + label);
  }
  return Number(s);
}

export function dutchColaRows(csv: string) {
  const start = csv.search(/^Rank,Model,/m);
  if (start < 0) throw new Error('Missing EuroEval header');
  const input = csv.slice(start);
  const keys = input.split(/\r?\n/, 1)[0].split(',');
  const scores = keys.filter((k) => k.replace(/<[^>]+>/g, '').trim() === 'dutch_cola');
  const required = ['Model', 'Open', 'Parameters', 'dutch_cola_failures', 'dutch_cola_scored'];
  if (scores.length !== 1 || required.some((k) => keys.filter((h) => h === k).length !== 1)) {
    throw new Error('Missing or ambiguous Dutch CoLA fields');
  }
  const result: LeaderboardRow[] = [];
  const seen = new Set<string>();
  for (const row of parseCsv(input)) {
    const cell = row[scores[0]].trim();
    if (cell === '-') continue;
    const model = row.Model.replace(/<[^>]+>/g, '').trim();
    const values = pair.exec(cell);
    if (!values || !model || seen.has(model) || !['✓', '✗'].includes(row.Open)) {
      throw new Error('Invalid or duplicate Dutch CoLA row for ' + model);
    }
    seen.add(model);
    const score = Number(values[1]);
    const macroF1 = Number(values[3]);
    const scored = count(row.dutch_cola_scored, 'scored count');
    const failedExamples = count(row.dutch_cola_failures, 'failure count');
    if (
      !scored ||
      Math.abs(score) > 100 ||
      macroF1 > 100 ||
      (values[2] === undefined) !== (values[4] === undefined)
    ) {
      throw new Error('Unexpected Dutch CoLA scores for ' + model);
    }
    const metrics: Record<string, number> = { macroF1, scored, failedExamples };
    const out: LeaderboardRow = { model, score, metrics, open: row.Open === '✓' };
    // The catalog groups both Llama 3.1 8B checkpoints under one ID.
    if (model === 'meta-llama/Llama-3.1-8B') out.setting = 'Base';
    if (model === 'meta-llama/Llama-3.1-8B-Instruct') out.setting = 'Instruct';
    const mode = /^(Qwen\/Qwen3-[\d.]+B|HuggingFaceTB\/SmolLM3-3B)#no-thinking$/.exec(model);
    if (mode) {
      out.model = mode[1];
      out.setting = 'No thinking';
    }
    if (values[2] !== undefined) {
      const width = Number(values[2]),
        f1Width = Number(values[4]);
      if (!Number.isFinite(width + f1Width)) throw new Error('Invalid Dutch CoLA margin');
      out.low = metrics.ciLow = Number((score - width).toFixed(2));
      out.high = metrics.ciHigh = Number((score + width).toFixed(2));
      metrics.macroF1Low = Number((macroF1 - f1Width).toFixed(2));
      metrics.macroF1High = Number((macroF1 + f1Width).toFixed(2));
    }
    if (row.Parameters !== '?') {
      const size = count(row.Parameters, 'model size');
      if (size) out.params = size / 1e9;
    }
    for (const [column, key] of [
      ['Vocabulary', 'vocabulary'],
      ['Context', 'contextWindow'],
    ]) {
      const value = row[column];
      if (value && value !== '?') metrics[key] = count(value, column);
    }
    result.push(out);
  }
  return result;
}

// The FAQ explicitly distinguishes validation runs from comparable test results.
export function dutchColaTest(rows: LeaderboardRow[]) {
  return rows.filter((r) => !/\((?:zero-shot, )?val\)$/.test(r.model));
}

const board: Leaderboard = {
  benchmark: 'dutch-cola',
  host: 'EuroEval',
  aliases: { 'google/gemma-3-270m': 'gemma-3-270m-base' },
  url: 'https://euroeval.com/leaderboards/dutch',
  feed,
  terms:
    'EuroEval publishes this public leaderboard and describes its confidence intervals at https://euroeval.com/faq/.',
  headline:
    'EuroEval reports the Matthews correlation coefficient for Dutch CoLA in percentage points. These results cover the test split. EuroEval marks validation runs separately.',
  exactMetrics: ['vocabulary', 'contextWindow', 'scored', 'failedExamples'],
  stats: {
    macroF1: { name: 'Macro F1', unit: '%', better: 'higher' },
    scored: { name: 'Scored examples', unit: 'count' },
    failedExamples: { name: 'Failed examples', unit: 'count', better: 'lower' },
    vocabulary: { name: 'Vocabulary size', unit: 'tokens' },
    contextWindow: { name: 'Context window', unit: 'tokens' },
  },
  async fetch() {
    const rows = dutchColaTest(dutchColaRows(await fetchText(feed)));
    if (rows.length < 90) throw new Error('Incomplete Dutch CoLA results');
    return rows;
  },
};
export default board;
