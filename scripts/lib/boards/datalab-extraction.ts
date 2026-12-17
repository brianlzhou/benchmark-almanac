// Datalab uses the same table layout for two different sets of PDFs.
import type { Leaderboard, LeaderboardRow } from '../../leaderboards/types.ts';
import { fetchText } from '../util.ts';
import { markdownTables } from './github-markdown.ts';

const editions = {
  'omni-extract-bench': {
    dataset: 'omni_extract_bench',
    release: 'OmniExtractBench v1.1 (620 documents, 20,001 pages)',
    terms: 'Datalab publishes the collection under CC BY 4.0. The card credits ExtractBench, Extend AI’s LongArray-Extract, Micro1 and Datalab.',
  },
  'extractbench-pro-flat': {
    dataset: 'extractbenchpro-flat',
    release: 'ExtractBenchPro-Flat (100 documents, 2,622 pages)',
    terms: 'Datalab releases ExtractBench Pro Flat under Apache 2.0 at https://huggingface.co/datasets/datalab-to/extractbenchpro-flat/blob/main/LICENSE.',
  },
};
type Benchmark = keyof typeof editions;
const columns = 'system|setting|USD / 1k pages|accuracy|coverage|misread|unfound|fabricated|invented item|invented field';
const errors = ['misread', 'unfound', 'fabricated', 'inventedItem', 'inventedField'] as const;
const original = [
  'Datalab Lumen Extract accurate', 'Datalab Lumen Extract balanced', 'Codex GPT-6.2 Sol (medium)',
  'Claude Code Opus 5.5', 'Reducto Deep Extract v3', 'Extend Operator (parse 2.5.0)',
  'Claude Code Sonnet 5.5', 'LlamaExtract Agentic Plus', 'LlamaExtract Agentic',
  'Claude Code Haiku 5.5', 'Codex GPT-6 Luna (medium)', 'Reducto Extract v4',
];

function rate(value: string) {
  if (!/^\d+(?:\.\d+)?$/.test(value) || Number(value) > 100) throw new Error('Invalid extraction rate: ' + value);
  return Number(value);
}

export function extractionRows(id: Benchmark, md: string): LeaderboardRow[] {
  const scope = editions[id].release;
  const results = md.split(/^## Results\s*$/m);
  const body = results[1]?.split(/^## /m)[0] ?? '';
  const tables = markdownTables(body);
  if (results.length !== 2 || !body.includes('Every system on ' + scope + ', run with citations enabled and scored with `field_matching`') ||
      !body.includes('failed documents count as 0') || !body.includes('25% data-sharing rate alongside list price') ||
      !body.includes('per 1,000 answered pages') || !body.includes('1,800 s per-document timeout') ||
      tables.length !== 1 || tables[0][0]?.join('|') !== columns)
    throw new Error('Review extraction scope, scoring or columns for ' + id);
  const seen = new Set<string>();
  const rows: LeaderboardRow[] = [];
  for (const cells of tables[0].slice(1)) {
    const [system, setting, cost, score, coverage, ...rates] = cells;
    const label = system + ' ' + setting;
    if (cells.length !== 10 || !system || !setting || seen.has(label) || !coverage.endsWith('%'))
      throw new Error('Invalid extraction row: ' + label);
    seen.add(label);
    const price = cost.match(/^\$(\d+(?:\.\d+)?)(?: \(\$(\d+(?:\.\d+)?) list\))?$/);
    if (!price || !Number.isFinite(+price[1]) || !(+price[1] > 0) || (system === 'Datalab') !== !!price[2] ||
        (price[2] && Math.abs(+price[2] * 0.75 - +price[1]) > 1e-8))
      throw new Error('Review extraction prices: ' + label);
    const metrics: Record<string, number> = { usdPer1kPages: +price[1], coverage: rate(coverage.slice(0, -1)) };
    errors.forEach((key, j) => { metrics[key] = rate(rates[j]); });
    if (price[2]) metrics.listUsdPer1kPages = +price[2];
    const accuracy = rate(score);
    // Accuracy and five disjoint error rates each have two printed decimal places.
    if (Math.abs(errors.reduce((sum, key) => sum + metrics[key], accuracy) - 100) > 0.030001)
      throw new Error('Review extraction error breakdown: ' + label);

    if (system === 'Codex') {
      const m = setting.match(/^(GPT-[^()]+?) \(([^()]+)\)$/);
      if (!m) throw new Error('Review Codex setting: ' + setting);
      rows.push({ model: m[1], harness: system, setting: m[2] + ' effort', score: accuracy, metrics });
    } else if (system === 'Claude Code') {
      if (!/^(?:Claude )?(?:Opus|Sonnet|Haiku) \d+(?:\.\d+)?$/.test(setting)) throw new Error('Review Claude Code setting: ' + setting);
      rows.push({ model: setting.startsWith('Claude ') ? setting : 'Claude ' + setting, harness: system, score: accuracy, metrics });
    } else {
      // Keep the product and tier together. The product registry knows these labels.
      rows.push({ model: label, score: accuracy, metrics });
    }
  }
  if (!original.every(key => seen.has(key))) throw new Error('Missing extraction systems for ' + id);
  return rows;
}

export function extractionBoard(id: Benchmark): Leaderboard {
  const { dataset, terms, release } = editions[id];
  const url = 'https://huggingface.co/datasets/datalab-to/' + dataset;
  const feed = url + '/raw/main/README.md';
  return {
    benchmark: id, url, feed, terms, harnesses: 'system',
    headline: release + '. Systems have 30 minutes per document. Failed documents score zero.',
    chart: {
      title: 'Field matching accuracy and price',
      x: { key: 'usdPer1kPages', label: 'US dollars per 1,000 answered pages', unit: '$', better: 'lower', log: true },
      y: { key: 'score', label: 'Field matching accuracy', unit: '%', better: 'higher' },
      note: 'Datalab applies a 25% discount for sharing data. Agent costs include sandbox compute. API costs use billed credits.',
    },
    exactMetrics: ['usdPer1kPages', 'listUsdPer1kPages'],
    stats: {
      usdPer1kPages: { name: 'Cost per 1,000 answered pages', unit: 'usd', better: 'lower' },
      listUsdPer1kPages: { name: 'List price per 1,000 answered pages', unit: 'usd', better: 'lower' },
      coverage: { name: 'Coverage', unit: '%', better: 'higher' },
      misread: { name: 'Misread rate', unit: '%', better: 'lower' },
      unfound: { name: 'Unfound rate', unit: '%', better: 'lower' },
      fabricated: { name: 'Fabricated rate', unit: '%', better: 'lower' },
      inventedItem: { name: 'Invented item rate', unit: '%', better: 'lower' },
      inventedField: { name: 'Invented field rate', unit: '%', better: 'lower' },
    },
    async fetch() { return extractionRows(id, await fetchText(feed)); },
  };
}
