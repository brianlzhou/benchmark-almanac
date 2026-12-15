// Shteriyanov et al., Table 2, Total Overall EMR, recall and precision. Tables 3–6 give scenario, negative-case, symbol and visibility results.
import type { Leaderboard } from './types.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';
import { numberIn } from '../lib/boards/doi-source-table.ts';
import { pdfText } from '../lib/boards/pdf-text.ts';
import { fetchText } from '../lib/util.ts';
import { text } from '../lib/html.ts';

const feed = 'https://research.chalmers.se/publication/549362/file/549362_Fulltext.pdf';

export default {
  benchmark: 'blueprintsymvl',
  url: 'https://doi.org/10.1016/j.rineng.2025.108171',
  feed,
  static: 'paper',
  terms: 'The authors publish BlueprintSymVL under CC BY 4.0. Energent publishes its own evaluation on its website.',
  headline: 'The score is the exact match rate for symbol counts and labels across all BlueprintSymVL regions. Energent reports a separate tool-assisted system.',
  parts: {
    baseline: { name: 'Baseline', group: 'Scenario' },
    dense: { name: 'Dense regions', group: 'Scenario' },
    similar: { name: 'Similar symbols', group: 'Scenario' },
    butterfly: { name: 'Butterfly', group: 'Symbol' },
    check: { name: 'Check', group: 'Symbol' },
    gate: { name: 'Gate', group: 'Symbol' },
    reducer: { name: 'Reducer', group: 'Symbol' },
    spacer: { name: 'Spacer', group: 'Symbol' },
    regular: { name: 'Regular', group: 'Visibility' },
    occluded: { name: 'Occluded', group: 'Visibility' },
  },
  stats: {
    recall: { name: 'Recall', unit: '%', better: 'higher' },
    precision: { name: 'Precision', unit: '%', better: 'higher' },
    fp: { name: 'False positives in negative regions', unit: 'count', better: 'lower' },
    baseline_recall: { name: 'Baseline recall', unit: '%', better: 'higher' },
    baseline_precision: { name: 'Baseline precision', unit: '%', better: 'higher' },
    dense_recall: { name: 'Dense regions recall', unit: '%', better: 'higher' },
    dense_precision: { name: 'Dense regions precision', unit: '%', better: 'higher' },
    similar_recall: { name: 'Similar symbols recall', unit: '%', better: 'higher' },
    similar_precision: { name: 'Similar symbols precision', unit: '%', better: 'higher' },
    butterfly_recall: { name: 'Butterfly recall', unit: '%', better: 'higher' },
    butterfly_precision: { name: 'Butterfly precision', unit: '%', better: 'higher' },
    check_recall: { name: 'Check recall', unit: '%', better: 'higher' },
    check_precision: { name: 'Check precision', unit: '%', better: 'higher' },
    gate_recall: { name: 'Gate recall', unit: '%', better: 'higher' },
    gate_precision: { name: 'Gate precision', unit: '%', better: 'higher' },
    reducer_recall: { name: 'Reducer recall', unit: '%', better: 'higher' },
    reducer_precision: { name: 'Reducer precision', unit: '%', better: 'higher' },
    spacer_recall: { name: 'Spacer recall', unit: '%', better: 'higher' },
    spacer_precision: { name: 'Spacer precision', unit: '%', better: 'higher' },
    regular_recall: { name: 'Regular recall', unit: '%', better: 'higher' },
    regular_precision: { name: 'Regular precision', unit: '%', better: 'higher' },
    occluded_recall: { name: 'Occluded recall', unit: '%', better: 'higher' },
    occluded_precision: { name: 'Occluded precision', unit: '%', better: 'higher' },
  },
  async fetch() {
    const lines = (await pdfText(feed)).split(/\n/).map(s => s.trim().replace(/\s+/g, ' ')).filter(Boolean);
    const models = ['GPT-4o', 'Gemini 2.5 Pro', 'InternVL 2.5 78B', 'Qwen 2.5 VL 72B'];
    const start = lines.indexOf('Overall Results.');
    const end = lines.findIndex((s, i) => i > start && s.startsWith('Table 7 '));
    const block = lines.slice(start, end);
    if (start < 0 || end < 0 || block.filter(l => l === models.join(' ')).length !== 4) throw new Error('BlueprintSymVL model order changed');
    const labels = {
      overall: 'Total Overall', baseline: 'Baseline', dense: 'Dense Regions', similar: 'Similar Symbols',
      butterfly: 'butterfly', check: 'check', gate: 'gate', reducer: 'reducer', spacer: 'spacer',
      regular: 'Regular', occluded: 'Occluded', fp: 'FP',
    };
    const entries = Object.entries(labels).map(([key, label]) => {
      const hits = block.filter(l => l.startsWith(label + ' ') && /^\d/.test(l.slice(label.length + 1)));
      if (hits.length !== 1) throw new Error('Missing BlueprintSymVL row ' + label);
      const data = hits[0].slice(label.length + 1).split(' ').map(numberIn);
      if (data.length !== (key === 'fp' ? 4 : 12)) throw new Error('Incomplete BlueprintSymVL row');
      return { key, data };
    });
    const rows = models.map((model, i) => {
      const metrics: Record<string, number> = {};
      for (const { key, data } of entries) {
        if (key === 'fp') { metrics.fp = data[i]; continue; }
        const prefix = key === 'overall' ? '' : key + '_';
        if (prefix) metrics[key] = data[i * 3];
        metrics[prefix + 'recall'] = data[i * 3 + 1];
        metrics[prefix + 'precision'] = data[i * 3 + 2];
      }
      return { model, setting: 'Single turn, high image detail, temperature 0', score: entries[0].data[i * 3], metrics };
    });
    const link = 'https://www.energent.ai/en/highlights/engineering-document-benchmarks';
    const page = text(await fetchText(link));
    const result = page.match(/BlueprintSymVL measures symbol recognition in engineering blueprints and P&IDs\. Energent reaches ([\d.]+)% exact match/);
    if (!result || !page.includes('executed it unmodified')) throw new Error('Missing Energent result or scorer statement');
    return checked([...rows, {
      model: 'Energent', setting: 'Agent with drawing inspection and code execution', score: numberIn(result[1]), link,
    }], 5);
  },
} satisfies Leaderboard;
