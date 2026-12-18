import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { checked, requireSummary } from '../lib/boards/public-result-tables.ts';

const dataset = 'pulsia/fr-bench-pdf2md-results';
const feed = 'https://huggingface.co/api/datasets/' + dataset;
const parts = {
  baseline: 'Baseline', forms: 'Forms', graphics: 'Graphics', handwritten: 'Handwritten',
  long_table: 'Long tables', multicolumn: 'Multicolumn', tiny_text: 'Tiny text',
};

export function frenchResult(text: string, path: string): LeaderboardRow {
  // Six original summaries use an unquoted NaN only in the missing time field.
  const body = text.replace(/("speed"\s*:\s*)NaN(?=\s*[,}])/, '$1null');
  const { config, results } = JSON.parse(body);
  const model = config.model_name;
  requireSummary(typeof model === 'string' && model.length && path === 'results/' + model.replaceAll('/', '_') + '_results.json', 'Model file');
  requireSummary(typeof results === 'object' && results !== null && Object.keys(results).length === 8, 'French OCR categories');
  const metric = (name: string) => {
    const v = results[name]?.acc;
    requireSummary(typeof v === 'number' && Number.isFinite(v) && v >= 0 && v <= 1, name);
    return v;
  };
  const metrics = Object.fromEntries(Object.keys(parts).map((name) => [name, metric(name)]));
  const speed = config.speed;
  if (speed !== null) {
    requireSummary(typeof speed === 'number' && Number.isFinite(speed) && speed > 0, 'Time per page');
    metrics.timePerPage = speed;
  }
  return { model, score: metric('All categories'), metrics, preserveScorePrecision: true };
}

export async function frenchRows(get: (address: string) => Promise<string>) {
  const listing = JSON.parse(await get(feed));
  requireSummary(listing.id === dataset && listing.gated === false && listing.private === false && listing.disabled === false &&
    /^[0-9a-f]{40}$/.test(listing.sha) && Array.isArray(listing.siblings), 'Public French OCR results manifest');
  const files = listing.siblings.map((s: { rfilename: string }) => s.rfilename)
    .filter((path: string) => path.startsWith('results/'));
  requireSummary(files.length >= 18 && files.length <= 100 && new Set(files).size === files.length, 'French OCR result files');
  const rows: LeaderboardRow[] = [];
  for (const path of files) {
    requireSummary(/^results\/[A-Za-z0-9][A-Za-z0-9._-]*_results\.json$/.test(path) && !path.includes('..'), 'Result filename');
    const raw = await get('https://huggingface.co/datasets/' + dataset + '/raw/' + listing.sha + '/' + path);
    rows.push(frenchResult(raw, path));
  }
  return checked(rows, 18);
}

export default {
  benchmark: 'fr-bench-pdf2md',
  url: 'https://huggingface.co/spaces/pulsia/fr-bench-pdf2md', feed,
  terms: 'The authors publish aggregate model results in a public Hugging Face dataset.',
  headline: 'The overall value is the All categories pass rate on a scale from 0 to 1.',
  parts,
  stats: { timePerPage: { name: 'Time per page', unit: 'seconds', better: 'lower' } },
  exactMetrics: [...Object.keys(parts), 'timePerPage'],
  async fetch() { return frenchRows((address) => fetchText(address)); },
} satisfies Leaderboard;
