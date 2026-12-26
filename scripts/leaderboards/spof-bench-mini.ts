import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchJson } from '../lib/util.ts';
import { kaggleFeed, KAGGLE_TERMS } from './kaggle-game-arena.ts';

const feed = kaggleFeed('zidanzhu', 'spof-bench-mini');
interface Numeric {
  value: number;
  hasConfidenceInterval: boolean;
  confidenceInterval?: number;
  confidenceIntervalNullable?: number;
  hasUnevenConfidenceInterval?: boolean;
  hasStandardDeviation?: boolean;
  standardDeviation?: number;
}
interface Column {
  benchmarkTaskName: string;
  taskVersion: number;
  sortRole: string;
  sortOrder: string;
  displayType: string;
  result: { evaluationDate: string; numericResult?: Numeric; numericResultNullable?: Numeric };
}
interface Model {
  modelVersionName: string;
  modelVersionSlug: string;
  modelVersionConfigName?: string;
  agentName?: string;
  harnessName?: string;
  taskResults: Column[];
}

// Kaggle ranks raw values on the overall column. The named column repeats them
// with a symmetric interval and a different display tag. Never apply a percentage factor.
function value(column: Column): Numeric {
  const { numericResult: a, numericResultNullable: b } = column.result;
  const n = b ?? a;
  if (!n || !Number.isFinite(n.value) || n.hasUnevenConfidenceInterval || n.hasStandardDeviation ||
      typeof n.hasConfidenceInterval !== 'boolean' || (n.standardDeviation ?? 0) !== 0 ||
      (!n.hasConfidenceInterval && (n.confidenceInterval ?? 0) !== 0) ||
      (n.confidenceIntervalNullable != null && n.confidenceIntervalNullable !== n.confidenceInterval) ||
      (a && b && (a.value !== b.value || a.confidenceInterval !== b.confidenceInterval ||
        a.confidenceIntervalNullable !== b.confidenceIntervalNullable || a.hasConfidenceInterval !== b.hasConfidenceInterval ||
        a.hasUnevenConfidenceInterval !== b.hasUnevenConfidenceInterval ||
        a.hasStandardDeviation !== b.hasStandardDeviation || a.standardDeviation !== b.standardDeviation))) {
    throw new Error('SPOF-Bench Mini has an inconsistent numeric result');
  }
  return n;
}

const slugs = new Map([
  ['Gemini 3.8 Flash', 'gemini-3.8-flash'],
  ['Gemini 3.1 Flash-Lite Preview', 'gemini-3.1-flash-lite-preview'],
  ['Gemini 3.5 Flash-Lite', 'gemini-3.5-flash-lite'],
  ['gpt-oss-120b', 'gpt-oss-120b'],
  ['GPT-5.4 nano', 'gpt-5.4-nano-2026-03-17'],
]);

export function spofMiniRows({ rows }: { rows: Model[] }): LeaderboardRow[] {
  if (!Array.isArray(rows)) throw new Error('Missing SPOF-Bench Mini leaderboard');
  const seen = new Set<string>();
  const labels = new Map<string, string>();
  const entries = rows.map<LeaderboardRow>(r => {
    const model = r.modelVersionName.trim();
    const slug = r.modelVersionSlug?.trim();
    if (!slug || (labels.has(slug) && labels.get(slug) !== model)) {
      throw new Error('SPOF-Bench Mini reused a model slug');
    }
    labels.set(slug, model);
    const overall = r.taskResults.find(c => c.benchmarkTaskName === '(Overall)');
    const mini = r.taskResults.find(c => c.benchmarkTaskName === 'SPOF-Bench Mini');
    if (!model || (slugs.has(model) && slugs.get(model) !== slug) ||
        !overall || !mini || r.taskResults.length !== 2 || overall.sortRole !== 'primary' ||
        overall.displayType !== 'rawValues' || mini.displayType !== 'percentages' || mini.sortRole !== 'unspecified' ||
        r.taskResults.some(c => c.taskVersion !== 1 || c.sortOrder !== 'descending')) {
      throw new Error('SPOF-Bench Mini changed its model, columns or scale');
    }
    const time = overall.result.evaluationDate;
    const a = value(overall);
    const b = value(mini);
    const width = b.confidenceInterval;
    if (typeof time !== 'string' || time !== mini.result.evaluationDate || !/^\d{4}-\d\d-\d\dT/.test(time) ||
        !Number.isFinite(Date.parse(time)) || new Date(time).toISOString().slice(0, 10) !== time.slice(0, 10) ||
        a.value !== b.value || a.hasConfidenceInterval || !b.hasConfidenceInterval ||
        width == null || !Number.isFinite(width) || width <= 0) {
      throw new Error('SPOF-Bench Mini changed the overall score or its interval');
    }
    const setting = r.modelVersionConfigName?.trim() || undefined;
    const harness = [r.agentName, r.harnessName].filter(Boolean).join(', ') || undefined;
    const key = JSON.stringify([model, setting, harness]);
    if (seen.has(key)) throw new Error('Duplicate SPOF-Bench Mini participant');
    seen.add(key);
    // Use the published decimal places to avoid binary noise on subtraction.
    const decimals = [a.value, width].map(n => {
      if (!/^-?\d+(?:\.\d{1,12})?$/.test(String(n))) throw new Error('SPOF-Bench Mini changed numeric precision');
      return String(n).split('.')[1]?.length ?? 0;
    });
    const places = Math.max(...decimals);
    const low = Number((a.value - width).toFixed(places));
    const high = Number((a.value + width).toFixed(places));
    if (!Number.isFinite(low) || !Number.isFinite(high) || !(low < a.value && a.value < high)) {
      throw new Error('Invalid SPOF-Bench Mini interval');
    }
    return { model, score: a.value, date: time.slice(0, 10), setting, harness, low, high,
      metrics: { ciLow: low, ciHigh: high }, preserveSourceNumbers: true };
  });
  for (const model of slugs.keys()) {
    if (!seen.has(JSON.stringify([model, null, null]))) throw new Error('Lost SPOF-Bench Mini entry for ' + model);
  }
  return entries;
}

const board: Leaderboard = {
  benchmark: 'spof-bench-mini',
  url: 'https://www.kaggle.com/benchmarks/zidanzhu/spof-bench-mini',
  feed,
  host: 'Kaggle',
  terms: KAGGLE_TERMS,
  retainParticipants: true,
  aliasesOnly: true,
  // The Preview row has no exact catalog identity. Keep its board name in others.
  aliases: {
    'Gemini 3.8 Flash': 'gemini-3-8-flash',
    'Gemini 3.5 Flash-Lite': 'gemini-3-5-flash-lite',
    'gpt-oss-120b': 'gpt-oss-120b',
    'GPT-5.4 nano': 'gpt-5-4-nano',
  },
  async fetch() { return spofMiniRows(await fetchJson<{ rows: Model[] }>(feed)); },
};
export default board;
