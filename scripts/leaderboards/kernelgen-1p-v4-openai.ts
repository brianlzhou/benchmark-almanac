import { createHash } from 'node:crypto';
import { jsonAt } from '../lib/html.ts';
import type { Leaderboard } from './types.ts';
import { fetchText } from '../lib/util.ts';

const board: Leaderboard = {
  benchmark: 'kernelgen-1p-v4-openai',
  host: 'OpenAI',
  static: 'paper',
  url: 'https://openai.com/index/introducing-gpt-6-3-astra/',
  // A fixed source. The sync reserves its archived flag for a refused live read.
  feed: 'https://web.archive.org/web/20261211193636/https://openai.com/index/introducing-gpt-6-3-astra/',
  terms: 'OpenAI published this chart in the GPT-6.3 Astra announcement. The reader uses the December 11, 2026 archive.',
  headline: 'KernelGen 1P version 4 score by effort. The separate system-card rubric has a different scale.',
  stats: {
    latencyMinutes: { name: 'Estimated latency', unit: 'minutes', better: 'lower' },
  },
  chart: {
    title: 'KernelGen 1P (v4)',
    x: { key: 'latencyMinutes', label: 'Estimated latency', unit: 'minutes', better: 'lower', log: true },
    y: { key: 'score', label: 'Score', unit: '%', better: 'higher' },
  },
  async fetch() {
    const html = await fetchText(board.feed, {}, 1);
    return parseV4(html);
  },
};

// Read just the archived chart data. Never execute the surrounding page or Vega expressions.
export function parseV4(html: string) {
  const marker = '"vegaLiteSpec":{"$schema":"https://vega.github.io/schema/vega-lite/v6.json","title":{"text":"KernelGen 1P (v4)"},';
  const text = html.split('\\' + '"').join('"');
  const pieces = text.split(marker);
  if (pieces.length !== 2 || text.split('KernelGen 1P (v4)').length !== 2)
    throw new Error('Expected exactly one KernelGen 1P v4 chart');
  // The layer and its label expressions affect how the raw data are displayed.
  // Pin the complete embedded specification, independently of the article wrapper.
  const chart = jsonAt<{
    data?: { values?: unknown[] };
    transform?: { as: string; calculate: string }[];
    encoding?: {
      x?: { field: string; type: string; title: string; scale?: { type: string } };
      y?: { field: string; type: string; title: string; axis?: { format: string } };
      color?: { field: string };
    };
  }>(text, pieces[0].length + '"vegaLiteSpec":'.length);
  if (createHash('sha256').update(JSON.stringify(chart)).digest('hex') !==
      '961d4d3065c46116950916b894ea97cb86071ad15c2202bbce3af256a458ca5c')
    throw new Error('KernelGen 1P v4 specification changed');
  const { x, y, color } = chart?.encoding ?? {};
  if (x?.field !== 'latencyMinutes' || x.type !== 'quantitative' || x.title !== 'Estimated latency' ||
      x.scale?.type !== 'log' || y?.field !== 'score' || y.type !== 'quantitative' || y.title !== 'Score' ||
      y.axis?.format !== '.1%' || color?.field !== 'model' || !Array.isArray(chart.transform) ||
      chart.transform.map((t: { as: string }) => t.as).join() !== 'label,latencyLabel,pointDescription' ||
      chart.transform.some((t: object) => Object.keys(t).sort().join() !== 'as,calculate')) {
    throw new Error('KernelGen chart axes, units or transforms changed');
  }
  const values = chart.data?.values;
  const expected = [
    ['GPT-6.2 Astra', 'max', 0.39, 23.2],
    ['GPT-6.3 Astra', 'max', 0.608, 39.6],
    ['GPT-6.3 Astra', 'persistent, 24h limit', 0.765, 1164],
  ] as const;
  if (!Array.isArray(values) || values.length !== expected.length) throw new Error('KernelGen series changed');
  return expected.map(([model, setting, fraction, latencyMinutes], i) => {
    const entry = values[i] as Record<string, unknown>;
    if (!entry || Object.keys(entry).sort().join() !== 'effortLabel,latencyMinutes,model,score' ||
        entry.model !== model || entry.effortLabel !== setting || entry.score !== fraction ||
        entry.latencyMinutes !== latencyMinutes) throw new Error('KernelGen series, model or unit changed');
    return { model, setting, score: Number((fraction * 100).toFixed(1)), metrics: { latencyMinutes }, link: board.url };
  });
}
export default board;
