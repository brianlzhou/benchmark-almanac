// HiDolphin/MaritimeOCRBench, README lines 175–181, Reference Results, Full-set Results (1888 samples), Overall. Lines 70–78 give task counts.
import type { Leaderboard } from './types.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';
import { numberIn, reviewedTable } from '../lib/boards/doi-source-table.ts';
import { markdownTables } from '../lib/boards/github-markdown.ts';
import { fetchText } from '../lib/util.ts';

const feed = 'https://modelscope.cn/datasets/HiDolphin/MaritimeOCRBench/resolve/master/README.md';

export default {
  benchmark: 'maritime-ocr-bench',
  url: 'https://www.modelscope.cn/datasets/HiDolphin/MaritimeOCRBench',
  feed,
  terms: 'HiDolphin publishes its MaritimeOCRBench dataset and evaluation README under the Apache License 2.0 on ModelScope.',
  headline: 'HiDolphin reports the overall reference score across all 1,888 examples in the released EvalScope evaluation.',
  parts: {
    ie: 'Information extraction',
    vqa: 'Visual question answering',
    parsing: 'Document parsing',
    json1: 'JSON spotting, 2D output',
    json2: 'JSON spotting, 1D output',
  },
  stats: {
    samples: { name: 'Samples', unit: 'count' },
    ie_samples: { name: 'IE samples', unit: 'count' },
    vqa_samples: { name: 'VQA samples', unit: 'count' },
    parsing_samples: { name: 'Parsing samples', unit: 'count' },
    json1_samples: { name: 'JSON spotting 1 samples', unit: 'count' },
    json2_samples: { name: 'JSON spotting 2 samples', unit: 'count' },
  },
  async fetch() {
    const source = await fetchText(feed);
    const grids = markdownTables(source);
    const distribution = reviewedTable(grids, '1f9bd4632728b2fe036f');
    const t = reviewedTable(grids, 'd567b058459aa08e91a8');
    if (!source.includes('Full-set Results (1888 samples)')) throw new Error('Missing Maritime-OCR-Bench full set');
    return checked(t.slice(1).map(([model, samples, overall, ...scores]) => {
      const metrics: Record<string, number> = { samples: numberIn(samples) };
      ['ie', 'vqa', 'parsing', 'json1', 'json2'].forEach((key, i) => {
        metrics[key] = numberIn(scores[i]);
        metrics[key + '_samples'] = numberIn(distribution[i + 1][2]);
      });
      return { model, setting: 'EvalScope reference evaluation', score: numberIn(overall), metrics };
    }));
  },
} satisfies Leaderboard;
