import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText, parseCsv } from '../lib/util.ts';

const csv = (revision: string) => 'https://raw.githubusercontent.com/run-llama/ParseBench/' + revision + '/leaderboard-v2.csv';
const feed = csv('abddf6d9efc22fd5cfcf6921e88a4f462549707f');
// PR #398 records the scorer and dataset in leaderboard/results-v2.yaml.
const rescore = csv('422fa8a74c25b32d6e207d4e7661c60df4bb7921');
const parts = {
  Text: { name: 'Text', group: 'Dimension' },
  Formatting: { name: 'Formatting', group: 'Dimension' },
  Tables: { name: 'Tables', group: 'Dimension' },
  Charts: { name: 'Charts', group: 'Dimension' },
  Visual_Grounding: { name: 'Visual grounding', group: 'Dimension' },
  Forms: { name: 'Forms', group: 'Dimension' },
} as const;
const dimensions = Object.keys(parts);
const header = ['Provider', 'Category', 'Overall', ...dimensions, 'Cost_Per_Page', 'Verified'].join(',');

function decimal(value: string, key: string, max = Infinity) {
  const number = Number(value);
  if (!/^\d+(?:\.\d+)?$/.test(value) || !Number.isFinite(number) || number > max) {
    throw new Error('ParseBench 2 invalid ' + key);
  }
  return number;
}

function ranking(body: string): LeaderboardRow[] {
  if (body.split(/\r?\n/, 1)[0] !== header) throw new Error('ParseBench 2 unexpected CSV header');
  const rows = parseCsv(body);
  if (rows.length !== 67) throw new Error('ParseBench 2 expected the 67 December 17 submissions');
  const seen = new Set<string>();
  return rows.map(r => {
    const provider = r.Provider.trim();
    const effort = provider.match(/\s*\((minimal|low|medium|high|max|xhigh|thinking)\)$/i);
    const model = effort ? provider.slice(0, effort.index).trim() : provider;
    const setting = effort?.[1].toLowerCase();
    const identity = JSON.stringify([model.toLowerCase(), setting]);
    if (!model || seen.has(identity)) throw new Error('ParseBench 2 missing or duplicate provider and setting');
    seen.add(identity);
    if (r.Verified !== 'yes' || !['Open Weight', 'Document Parsers', 'Vision Models'].includes(r.Category)) {
      throw new Error('ParseBench 2 unexpected verification or category');
    }
    const metrics: Record<string, number> = {};
    for (const key of dimensions) metrics[key] = decimal(r[key], key, 100);
    // The published CSV uses cents. An empty cell means the price is unknown.
    const cost = r.Cost_Per_Page === '' ? undefined : decimal(r.Cost_Per_Page, 'Cost_Per_Page') / 100;
    if (cost !== undefined) metrics.Cost_Per_Page = cost;
    return { model, setting, score: decimal(r.Overall, 'Overall', 100), cost, verified: true,
      open: r.Category === 'Open Weight' ? true : undefined, metrics };
  });
}

export default {
  benchmark: 'parsebench-2',
  headline: 'The ranking uses the December 17 results. The December 18 and December 23 tables use scorer 2.3.0 with datasets v2.14 and v2.17 respectively.',
  parts,
  url: 'https://parsebench.ai',
  feed,
  terms: 'LlamaIndex publishes this downloadable CSV in the public ParseBench repository; robots.txt permits the raw file path.',
  stats: { Cost_Per_Page: { name: 'Cost per page', unit: 'usd', better: 'lower' } },
  chart: {
    title: 'Score against cost per page',
    note: 'Overall score against cost per page across reasoning efforts, matching the cost versus score chart on ParseBench.',
    x: { key: 'cost', label: 'Cost per page', unit: '$', better: 'lower', log: true },
    y: { key: 'score', label: 'Overall score', unit: '%', better: 'higher' },
  },
  verified: 'marked verified in the ParseBench 2 results CSV',
  async fetch(): Promise<LeaderboardRow[]> {
    // All three editions have identical headers. Watch the moving file for the next
    // change, but never substitute its measurements for the earlier ranking.
    const [previous, reviewed, latest] = await Promise.all([fetchText(feed), fetchText(rescore), fetchText(csv('main'))]);
    if (reviewed !== latest || !reviewed.startsWith(header) || parseCsv(reviewed).length !== 69) {
      throw new Error('ParseBench 2 changed since the December 23 rescore. Review the scorer and dataset versions.');
    }
    return ranking(previous);
  },
} satisfies Leaderboard;
