// Volkanovska, NLP4Ecology 2025, Table 4, printed page 30 (PDF page 7), Average F1 score (all prompts) by model and encoding.
import type { Leaderboard } from './types.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';
import { createHash } from 'node:crypto';
import { fetchBytes } from '../lib/util.ts';

const feed = 'https://aclanthology.org/2025.nlp4ecology-1.7.pdf';

export default {
  benchmark: 'biodivner',
  url: 'https://aclanthology.org/2025.nlp4ecology-1.7/',
  feed,
  host: 'Elena Volkanovska',
  static: 'paper',
  terms: 'The ACL Anthology hosts the workshop paper. The importer verifies the source PDF before reading the transcribed figure values.',
  headline: 'The study reports average F1 across all prompts for token and string encodings on the BiodivNER test split. Each encoding has its own published average.',
  aliases: { 'gpt-4o-2024-05-13': 'gpt-4o-may-2024' },
  stats: {
    span: { name: 'Average span and category match rate', unit: '%', better: 'higher' },
    cluster1_f1: { name: 'Class cluster 1, 4 examples, F1', unit: 'score', better: 'higher' },
    cluster1_span: { name: 'Class cluster 1, 4 examples, span and category match rate', unit: '%', better: 'higher' },
    cluster2_f1: { name: 'Class cluster 2, 4 examples, F1', unit: 'score', better: 'higher' },
    cluster2_span: { name: 'Class cluster 2, 4 examples, span and category match rate', unit: '%', better: 'higher' },
    cluster3_f1: { name: 'Class cluster 3, 4 examples, F1', unit: 'score', better: 'higher' },
    cluster3_span: { name: 'Class cluster 3, 4 examples, span and category match rate', unit: '%', better: 'higher' },
    random3_f1: { name: 'Random examples, k = 3, F1', unit: 'score', better: 'higher' },
    random3_span: { name: 'Random examples, k = 3, span and category match rate', unit: '%', better: 'higher' },
    random4_f1: { name: 'Random examples, k = 4, F1', unit: 'score', better: 'higher' },
    random4_span: { name: 'Random examples, k = 4, span and category match rate', unit: '%', better: 'higher' },
    random5_f1: { name: 'Random examples, k = 5, F1', unit: 'score', better: 'higher' },
    random5_span: { name: 'Random examples, k = 5, span and category match rate', unit: '%', better: 'higher' },
    similar3_f1: { name: 'Similar examples, k = 3, F1', unit: 'score', better: 'higher' },
    similar3_span: { name: 'Similar examples, k = 3, span and category match rate', unit: '%', better: 'higher' },
    similar4_f1: { name: 'Similar examples, k = 4, F1', unit: 'score', better: 'higher' },
    similar4_span: { name: 'Similar examples, k = 4, span and category match rate', unit: '%', better: 'higher' },
    similar5_f1: { name: 'Similar examples, k = 5, F1', unit: 'score', better: 'higher' },
    similar5_span: { name: 'Similar examples, k = 5, span and category match rate', unit: '%', better: 'higher' },
  },
  async fetch() {
    // These values are printed in a raster figure. Reject revisions until checked visually.
    const digest = createHash('sha256').update(new Uint8Array(await fetchBytes(feed))).digest('hex');
    if (digest !== '8a9e289c00897d857c5d8e6ac40763cb12ae21aa2426b91f1b521d94a0852c1d') {
      throw new Error('The source figure must be checked again');
    }
    // Each column starts with the all-prompts value, followed by clusters 1–3,
    // random k=3,4,5 and similar k=3,4,5. Decimal commas are decimal points here.
    const data = [
      ['gpt-4o-mini', 'Tokens',  [0.27, 0.21, 0.26, 0.21, 0.23, 0.25, 0.25, 0.34, 0.34, 0.35], [27, 21, 26, 21, 23, 25, 25, 34, 34, 35]],
      ['gpt-4o-mini', 'Strings', [0.30, 0.28, 0.24, 0.25, 0.26, 0.27, 0.29, 0.36, 0.36, 0.38], [31, 23, 22, 36, 28, 27, 28, 36, 37, 38]],
      ['gpt-4o-2024-05-13', 'Tokens',  [0.37, 0.34, 0.42, 0.35, 0.32, 0.33, 0.31, 0.40, 0.46, 0.37], [41, 41, 57, 46, 34, 36, 32, 39, 49, 34]],
      ['gpt-4o-2024-05-13', 'Strings', [0.33, 0.28, 0.20, 0.22, 0.29, 0.39, 0.39, 0.46, 0.38, 0.38], [40, 24, 31, 44, 38, 41, 40, 46, 46, 46]],
      ['Meta-Llama-3.1-70B-Instruct', 'Tokens',  [0.29, 0.20, 0.27, 0.24, 0.28, 0.25, 0.27, 0.34, 0.35, 0.38], [34, 33, 29, 36, 31, 34, 27, 37, 42, 39]],
      ['Meta-Llama-3.1-70B-Instruct', 'Strings', [0.28, 0.16, 0.25, 0.23, 0.27, 0.26, 0.27, 0.33, 0.36, 0.36], [29, 21, 24, 36, 27, 26, 29, 32, 34, 34]],
      ['Meta-Llama-3.1-405B-Instruct', 'Tokens',  [0.30, 0.22, 0.33, 0.23, 0.31, 0.30, 0.26, 0.35, 0.35, 0.38], [34, 47, 43, 38, 31, 30, 26, 28, 26, 37]],
      ['Meta-Llama-3.1-405B-Instruct', 'Strings', [0.33, 0.29, 0.28, 0.28, 0.33, 0.33, 0.30, 0.37, 0.39, 0.40], [33, 28, 26, 37, 34, 34, 29, 35, 37, 38]],
    ] as const;
    return checked(data.map(([model, setting, f1, span]) => {
      const metrics: Record<string, number> = { span: span[0] };
      const labels = ['cluster1', 'cluster2', 'cluster3', 'random3', 'random4', 'random5', 'similar3', 'similar4', 'similar5'];
      labels.forEach((key, j) => {
        metrics[key + '_f1'] = f1[j + 1];
        metrics[key + '_span'] = span[j + 1];
      });
      return { model, setting, score: f1[0], metrics };
    }), 8);
  },
} satisfies Leaderboard;
