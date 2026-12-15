// OpenAI publishes each effort three times, once per horizontal axis. Never take
// a best score across axes. The visible time unit is minutes despite the field name.
import { createHash } from 'node:crypto';
import { nextFlight, jsonAt } from '../../lib/html.ts';
import { fetchText } from '../../lib/util.ts';
import type { LeaderboardRow } from '../types.ts';

export const julyPage = 'https://openai.com/index/gpt-5-6/';
const charts = {
  debugging: {
    title: 'Internal Research Debugging Evaluation', size: 26, axis: 'Rubric score',
    sha: '072ec0bf92fbe9777f3eac7ac9b6ddf96f985024a74b9b741f337a96a287cf28',
  },
  kernel: {
    title: 'KernelGen 1P', size: 25, axis: 'Score',
    sha: '5dd1214c0a03c4ffd4984dea32584a610b1303cd462835588508c2d6c837a018',
  },
};
type Series = keyof typeof charts;
type Point = {
  model: string;
  x_metric: string;
  x_value: number;
  score: number;
  juice_index: number;
  juice_level: string;
};
type Spec = {
  title?: { text?: string; subtitle?: string };
  data?: { values?: Point[] };
  layer?: { encoding?: {
    x: { axis: { labelExpr: string } };
    y: { field: string; axis: { title: string; format: string } };
  } }[];
};

export function parseJuly(html: string, series: Series): LeaderboardRow[] {
  const spec = charts[series];
  const text = nextFlight(html);
  const hits = [...text.matchAll(/"vegaLiteSpec":/g)]
    .map(m => jsonAt<Spec | null>(text, m.index! + m[0].length))
    .filter(s => s?.title?.text === spec.title);
  const chart = hits[0];
  if (hits.length !== 1 || !chart || chart.title?.subtitle !== 'Self-Improvement')
    throw new Error('Missing or ambiguous July chart: ' + spec.title);
  // Pin only this embedded chart. Unrelated article and navigation edits can change the page.
  if (createHash('sha256').update(JSON.stringify(chart)).digest('hex') !== spec.sha)
    throw new Error('July chart changed: ' + spec.title);
  const enc = chart.layer?.[0]?.encoding;
  const data = chart.data?.values;
  if (enc?.y.field !== 'score' || enc.y.axis.format !== '.0%' || enc.y.axis.title !== spec.axis ||
      !enc.x.axis.labelExpr.includes("' min'") || !Array.isArray(data) || data.length !== spec.size * 3)
    throw new Error('Incorrect July chart axes or series length');
  const effort = ['none','low','medium','high','xhigh','max'];
  const runs = new Map<string, LeaderboardRow>();
  for (const p of data) {
    if (typeof p.model !== 'string' || !p.model || p.juice_level !== effort[p.juice_index] ||
        !Number.isFinite(p.score) || p.score < 0 || p.score > 1 || !Number.isFinite(p.x_value) || p.x_value <= 0)
      throw new Error('Invalid July result');
    const k = p.model + '|' + p.juice_level;
    const score = Number((p.score * 100).toPrecision(15));
    const r: LeaderboardRow = runs.get(k) ?? {
      model: p.model, score, setting: 'July 2026 · ' + p.juice_level, link: julyPage,
    };
    if (r.score !== score) throw new Error('Inconsistent score across July axes');
    if (p.x_metric === 'latency_s' && !r.metrics) r.metrics = { latencyMinutes: p.x_value };
    else if (p.x_metric === 'api_cost_usd' && r.cost === undefined) r.cost = p.x_value;
    else if (p.x_metric === 'output_tokens' && r.tokens === undefined) r.tokens = p.x_value;
    else throw new Error('Duplicate or unknown July axis');
    runs.set(k, r);
  }
  const rows = [...runs.values()];
  if (rows.length !== spec.size || rows.some(r => !r.metrics || !r.cost || !r.tokens))
    throw new Error('Incomplete July chart');
  return rows;
}

export async function julyRows(series: Series): Promise<LeaderboardRow[]> {
  return parseJuly(await fetchText(julyPage, {}, 1), series);
}
