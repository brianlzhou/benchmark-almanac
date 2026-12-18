import type { Leaderboard } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { checked, numberIn, requireSummary } from '../lib/boards/public-result-tables.ts';

const url = 'https://scalableworlds.ai/research/falselead/';

export function falseLeadRows(html: string) {
  const tables = [...html.matchAll(/<table\b[^>]*>([\s\S]*?)<\/table>/gi)].map((x) => x[1])
    .filter((x) => x.includes('Recall (avg@3)') && x.includes('Three-run recall') && x.includes('Precision'));
  requireSummary(tables.length === 1, 'FalseLead table');
  const raw = [...tables[0].matchAll(/<tr\b[^>]*>([\s\S]*?)<\/tr>/gi)].map((x) => x[1]);
  const cut = raw.findIndex((r) => r.includes('One run per task'));
  requireSummary(cut >= 7 && raw[0].includes('Recall (avg@3)') && raw[0].indexOf('Three-run recall') < raw[0].indexOf('Precision'),
    'FalseLead recall columns and single-run boundary');
  return checked(raw.slice(1, cut).map((row) => {
    const model = row.match(/<span class="lb-name">([^<]+)<\/span>/)?.[1];
    const config = row.match(/<span class="lb-harness">([^<]+?) · ([^<]+)<\/span>/);
    const cells = [...row.matchAll(/<td\b[^>]*>([\s\S]*?)<\/td>/g)].map((m) => m[1].trim());
    requireSummary(model && config && cells.length === 5 && row.includes('class="col-primary"'), 'Main three-run model');
    return { model, harness: config[1], setting: config[2], trials: 3, score: numberIn(cells[2]),
      metrics: { threeRun: numberIn(cells[3]), precision: numberIn(cells[4]) } };
  }), 6);
}

export default {
  benchmark: 'falselead', url, feed: url,
  terms: 'Scalable Worlds publishes this comparison on the public project page.',
  headline: 'Mean recall covers three runs per task. One-run results use a separate protocol.',
  harnesses: 'system',
  stats: {
    threeRun: { name: 'Three-run recall', unit: '%', better: 'higher' },
    precision: { name: 'Precision', unit: '%', better: 'higher' },
  },
  async fetch() { return falseLeadRows(await fetchText(url)); },
} satisfies Leaderboard;
