import type { Leaderboard, LeaderboardRow } from './types.ts';
import { tables } from '../lib/html.ts';
import { fetchText } from '../lib/util.ts';

const url = 'https://predictaboard.github.io/';
const fields = ['LLM', 'Predictive Method', 'Features', '0.8 PVR', '0.9 PVR', '0.95 PVR', 'Area under ARC'];

function fraction(value: string): number {
  if (!/^(?:0(?:\.\d+)?|1(?:\.0+)?)$/.test(value)) throw new Error('PredictaBoard: invalid fraction ' + value);
  return Number(value);
}

interface Result {
  model: string;
  assessor: string;
  features: string;
  area: number;
  p80: number;
  p90: number;
  p95: number;
}

function split(page: string, id: 'ID' | 'OOD') {
  const sections = page.split('id="leaderboard-' + id + '"');
  if (sections.length !== 2) throw new Error('PredictaBoard: expected one ' + id + ' section');
  const table = sections[1].match(/^[^>]*>\s*(<table\b[\s\S]*?<\/table>)/i);
  if (!table) throw new Error('PredictaBoard: missing ' + id + ' table');
  const [header, ...data] = tables(table[1])[0];
  if (header?.length !== fields.length || header.some((cell, i) => cell.text !== fields[i]))
    throw new Error('PredictaBoard: changed column names on ' + id);
  const out = new Map<string, Result>();
  for (const row of data) {
    const [model, assessor, features, ...metrics] = row.map((c) => c.text);
    if (!model || !assessor || !features || metrics.length !== 4) throw new Error('PredictaBoard: malformed row on ' + id);
    const [p80, p90, p95, area] = metrics.map(fraction);
    if (p80 < p90 || p90 < p95) throw new Error('PredictaBoard: non-monotone threshold coverage on ' + id);
    const key = JSON.stringify([model, assessor, features]);
    if (out.has(key)) throw new Error('PredictaBoard: duplicate pair on ' + id);
    out.set(key, { model, assessor, features, p80, p90, p95, area });
  }
  return out;
}

export function predictaRows(html: string): LeaderboardRow[] {
  // Each row has two obsolete columns in comments. Match the rendered cells only.
  const page = html.replace(/<!--[\s\S]*?-->/g, '');
  const main = split(page, 'ID'),
    transfer = split(page, 'OOD');
  for (const key of transfer.keys()) if (!main.has(key)) throw new Error('PredictaBoard: unpaired BBH result ' + key);
  return Array.from(main, ([key, row]) => {
    const bbh = transfer.get(key);
    return {
      model: row.model,
      harness: row.assessor,
      setting: row.features,
      score: row.area,
      metrics: {
        p80: row.p80,
        p90: row.p90,
        p95: row.p95,
        ...(bbh ? { bbh: bbh.area, bbh80: bbh.p80, bbh90: bbh.p90, bbh95: bbh.p95 } : {}),
      },
    };
  });
}

const board: Leaderboard = {
  benchmark: 'predictaboard',
  url,
  feed: url,
  terms: 'The authors publish both results tables on GitHub Pages without a robots.txt restriction.',
  harnesses: 'system',
  headline:
    'The score is the area under the accuracy–rejection curve on held-out MMLU-Pro questions. Each row pairs a model with an assessor and its input features. PVR is the fraction of questions retained at a given minimum accuracy. BIG-Bench Hard (BBH) tests transfer separately.',
  parts: { bbh: { name: 'BBH · Area under the curve', unit: 'score', better: 'higher' } },
  stats: Object.fromEntries(
    ['p', 'bbh'].flatMap((k) =>
      [80, 90, 95].map((n) => [
        k + n,
        { name: (k === 'p' ? 'MMLU-Pro' : 'BBH') + ' · PVR at ' + n + '%', unit: 'score', better: 'higher' as const },
      ]),
    ),
  ),
  async fetch() {
    const rows = predictaRows(await fetchText(url));
    if (rows.length < 492 || rows.filter((r) => r.metrics?.bbh !== undefined).length < 456)
      throw new Error('PredictaBoard: incomplete leaderboard');
    return rows;
  },
};
export default board;
