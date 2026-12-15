import type { Leaderboard } from './types.ts';
import { fetchJson, fetchText } from '../lib/util.ts';
import { checkedRows, guardFrontierSnapshot } from '../lib/boards/lb-w4-webb-snapshot.ts';

const url = 'https://accounting.penrose.com/';
const feed = url + 'backup_metrics.json';
const chart = url + 'assets/index-CqLoGcZE.js';
const labels = ['Claude Opus 4', 'Claude Sonnet 4', 'Grok 4'];
const months = ['2021-02', '2021-03', '2021-04', '2021-05', '2021-06', '2021-07', '2021-08',
  '2021-09', '2021-10', '2021-11', '2021-12', '2022-01', '2022-02', '2022-03'];
const monthKey = (m: string) => 'balance' + m.replace('-', '');
interface Results {
  metadata: { models: string[]; common_dates: string[] };
  models: Record<string, { dates: string[]; luke_metrics: number[] }>;
}

const board: Leaderboard = {
  benchmark: 'accountingbench-penrose', static: 'paper', url, feed,
  terms: 'Penrose publishes the monthly metrics and the program that draws its accounting benchmark charts.',
  headline: 'Months before account balance accuracy first falls below 95%, counting the initial balance as the Penrose chart does.',
  stats: Object.fromEntries(months.map(m => [monthKey(m), {
    name: 'Account balance accuracy, ' + m, unit: '%', better: 'higher' as const,
  }])),
  async fetch() {
    const data: Results = await fetchJson(feed);
    const script = await fetchText(chart);
    // The chart includes three other agents that did not close even one month.
    // Confirm both the chart rule and the three explicit zeroes before using them.
    if (!script.includes('fetch("/backup_metrics.json")') || !script.includes('Grok 4 and Claude 4') ||
        !script.includes('chart_id:"material-misstatement"') ||
        !script.includes('const S=T.findIndex(R=>R<.95);return S===-1?T.length:S') ||
        !script.includes('r=i.metadata.models,l=r.map(T=>o(i.models[T].luke_metrics)),u=[...r,"gemini 2.5 pro","o3","o4-mini"],d=[...l,0,0,0]') ||
        data.metadata.models.join('|') !== 'opus|sonnet|grok' ||
        !data.metadata.common_dates.every((d, i) => d.slice(0, 7) === months[i + 1]) ||
        data.metadata.common_dates.length !== months.length - 1) throw new Error('Penrose chart definition changed');

    const runs = data.metadata.models.map((id, i) => {
      const { dates, luke_metrics: accuracy } = data.models[id];
      if (accuracy.length !== months.length || dates.length !== months.length || accuracy[0] !== 1 ||
          dates.some((d, j) => d.slice(0, 7) !== months[j]) ||
          accuracy.some(x => !Number.isFinite(x) || x < 0 || x > 1)) throw new Error('Invalid Penrose month');
      const firstBelow = accuracy.findIndex(x => x < 0.95);
      return { model: labels[i], score: firstBelow === -1 ? accuracy.length : firstBelow,
        metrics: Object.fromEntries(accuracy.map((x, j) => [monthKey(months[j]), x * 100])) };
    });
    return checkedRows([...runs, ...['Gemini 2.5 Pro', 'o3', 'o4-mini'].map(model => ({
      model: guardFrontierSnapshot(model), score: 0,
    }))], 6, 'AccountingBench');
  },
};
export default board;
