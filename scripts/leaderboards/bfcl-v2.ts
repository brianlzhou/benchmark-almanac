// Berkeley's September 2024 V2 leaderboard loads data_combined.csv. Its separate
// “See Only Live Category” page and the launch comparison report component scores.
// The combined table was last updated September 13. The archive captured the CSV
// September 18, before V3 added multi-turn tasks on September 19.
import type { Leaderboard } from './types.ts';
import { fetchJson, fetchText, parseCsv } from '../lib/util.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';

const feed = 'https://web.archive.org/web/20240918225146id_/https://gorilla.cs.berkeley.edu/data_combined.csv';
const comparison = 'https://gorilla.cs.berkeley.edu/assets/blog12_chart_data.json';
const combined = [
  'AST Summary', 'Exec Summary', 'Simple AST', 'Multiple AST', 'Parallel AST', 'Parallel Multiple AST',
  'Simple Exec', 'Multiple Exec', 'Parallel Exec', 'Parallel Multiple Exec', 'Irrelevance Detection', 'Relevance Detection',
];
const plots = [
  'Overall Accuracy', 'AST Summary', 'Simple Function AST', 'Multiple Functions AST',
  'Parallel Functions AST', 'Parallel Multiple AST', 'Irrelevance Detection',
];
const price = 'Cost ($ Per 1k Function Calls)';
const times = {
  latency: 'Latency Mean (s)',
  latencyStd: 'Latency Standard Deviation (s)',
  latencyP95: 'Latency 95th Percentile (s)',
};
const columns = ['Rank', 'Overall Acc', 'Model', 'Model Link', 'Organization', 'License', ...combined, price, ...Object.values(times)];
type Chart = { data: { type: string; name: string; x: string[]; y?: string[]; text?: string[] }[] };

function percentage(value: string) {
  if (!/^\d+(?:\.\d+)?%$/.test(value) || parseFloat(value) > 100) throw new Error('Invalid BFCL V2 accuracy');
  return parseFloat(value);
}

function measurement(value: string) {
  if (value === 'N/A') return undefined;
  if (!/^\d+(?:\.\d+)?$/.test(value) || !Number.isFinite(Number(value))) throw new Error('Invalid BFCL V2 cost or latency');
  return Number(value);
}

function componentScores(charts: Record<string, Chart>, labels: string[]) {
  const components = new Map(labels.map(label => [label, {} as Record<string, number>]));
  for (const field of plots) {
    const [first, live, points] = charts[field].data;
    const names = points.text, y = points.y;
    if (first.type !== 'histogram' || first.name !== 'BFCL' || live.type !== 'histogram' || live.name !== 'BFCL Live' ||
        points.type !== 'scatter' || points.name !== 'Models' || !names || !y || new Set(names).size !== labels.length ||
        [first.x, live.x, points.x, y, names].some(values => values.length !== labels.length)) {
      throw new Error('Incomplete BFCL launch comparison');
    }
    names.forEach((label, i) => {
      const parts = components.get(label);
      if (!parts || points.x[i] !== first.x[i] || y[i] !== live.x[i]) throw new Error(`Inconsistent BFCL comparison: ${label}`);
      parts['V1: ' + field] = percentage(first.x[i]);
      parts['Live: ' + field] = percentage(live.x[i]);
    });
  }
  return components;
}

const board: Leaderboard = {
  benchmark: 'bfcl-v2',
  url: 'https://web.archive.org/web/20240916065145/https://gorilla.cs.berkeley.edu/leaderboard.html',
  feed,
  terms: 'The Internet Archive preserves Berkeley’s combined BFCL V2 table. The Berkeley launch article publishes the V1 and Live comparison charts.',
  parts: Object.fromEntries([
    ...combined.map(name => [name, { name, group: 'Combined', unit: '%' }]),
    ...['V1', 'Live'].flatMap(group => plots.map(name => [group + ': ' + name, { name, group: group + ' comparison', unit: '%' }])),
  ]),
  stats: {
    rank: { name: 'Leaderboard rank', unit: 'count', better: 'lower' },
    latency: { name: 'Mean latency', unit: 'seconds', better: 'lower' },
    latencyStd: { name: 'Latency standard deviation', unit: 'seconds', better: 'lower' },
    latencyP95: { name: '95th percentile latency', unit: 'seconds', better: 'lower' },
  },
  aliases: {
    'GPT-4o-2024-05-13': 'gpt-4o-may-2024',
    'GPT-4o-2024-08-06': 'gpt-4o-aug-2024',
    'GPT-4o-mini-2024-07-18': 'gpt-4o-mini',
    'GPT-4-0125-Preview': 'gpt-4-turbo-jan-2024',
    'Claude-3.5-Sonnet-20240620': 'claude-3-5-sonnet',
    'Gemini-1.5-Pro-Preview-0514': 'gemini-1-5-pro-may-2024',
    'Gemini-1.5-Flash-Preview-0514': 'gemini-1-5-flash-may-2024',
    'o1-preview-2024-09-12': 'o1-preview',
    'o1-mini-2024-09-12': 'o1-mini',
    'DBRX-Instruct': 'dbrx',
  },
  async fetch() {
    const body = await fetchText(feed);
    const rows = parseCsv(body);
    const labels = rows.map(r => r.Model);
    if (body.split(/\r?\n/, 1)[0] !== columns.join(',') || rows.length !== 74 || new Set(labels).size !== rows.length) {
      throw new Error('Not the combined BFCL V2 leaderboard');
    }
    const comparisons = componentScores(await fetchJson<Record<string, Chart>>(comparison), labels);
    return checked(rows.map((row, index) => {
      const match = row.Model.match(/^(.+?) \((FC(?: Auto| Any| tools-\d{4}-\d\d-\d\d)?|Prompt(?:ing)?)\)( \(Original\))?$/);
      if (!match || row.Rank !== String(index + 1) || !row.License || !row.Organization || !/^https:\/\/\S+$/.test(row['Model Link'])) {
        throw new Error(`Unexpected BFCL V2 entry: ${row.Model}`);
      }
      // The original Command R+ differs from the August refresh.
      const model = match[1] + (match[3] ?? '');
      const setting = match[2] === 'FC' ? 'native function calling' : /^Prompt/.test(match[2]) ? 'prompted' : match[2];
      const metrics: Record<string, number> = { rank: Number(row.Rank), ...comparisons.get(row.Model) };
      for (const column of combined) metrics[column] = percentage(row[column]);
      for (const [key, column] of Object.entries(times)) {
        const value = measurement(row[column]);
        if (value !== undefined) metrics[key] = value;
      }
      const perThousand = measurement(row[price]);
      return {
        model, score: percentage(row['Overall Acc']), setting, date: '2024-09-13',
        license: row.License, link: row['Model Link'], metrics,
        cost: perThousand === undefined ? undefined : perThousand / 1000,
      };
    }), 74);
  },
};

export default board;
