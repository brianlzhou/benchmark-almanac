import { pausedBoard } from '../../src/lib/source-pauses.ts';
import type { Leaderboard } from './types.ts';
import { chartRows as paperChartRows } from '../lib/boards/transcribed-chart.ts';
import { completePaperScores, type PaperComponents } from '../lib/boards/complete-paper-scores.ts';

// Aali et al., JAMIA, DOI 10.1093/jamia/ocae312, PMC11833472 Figure 4B, embedded image ocae312f4.jpg. One horizontal row per fixed fine-tune. Table 1B and quantitative evaluation methods.
const rows: PaperComponents[] = [
  {
    model: 'Llama 2 13B (MIMIC-IV-BHC QLoRA, 0–1,024 training tokens)',
    metrics: { short: 86.9, medium: 86.5, long: 85.7, shortSpread: 2.3, mediumSpread: 2.7, longSpread: 2.7 },
    setting: 'Fixed fine-tune · 4,096-token model window',
    params: 13,
  },
  {
    model: 'Llama 2 13B (MIMIC-IV-BHC QLoRA, 1,024–2,048 training tokens)',
    metrics: { short: 85.5, medium: 86.6, long: 86.3, shortSpread: 2.9, mediumSpread: 3.6, longSpread: 3.4 },
    setting: 'Fixed fine-tune · 4,096-token model window',
    params: 13,
  },
  {
    model: 'Llama 2 13B (MIMIC-IV-BHC QLoRA, 2,048–4,096 training tokens)',
    metrics: { short: 83.5, medium: 84.7, long: 84.6, shortSpread: 3.3, mediumSpread: 2.7, longSpread: 3.4 },
    setting: 'Fixed fine-tune · 4,096-token model window',
    params: 13,
  },
  {
    model: 'Llama 2 13B (MIMIC-IV-BHC QLoRA, 0–4,096 training tokens)',
    metrics: { short: 85.6, medium: 86.6, long: 86.9, shortSpread: 2.6, mediumSpread: 3.6, longSpread: 4.4 },
    setting: 'Fixed fine-tune · 4,096-token model window',
    params: 13,
  },
];

const board: Leaderboard = {
  benchmark: 'mimic-iv-bhc',
  url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC11833472/#ocae312-F4',
  feed: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC11833472/',
  terms: 'The research team reports BERTScore in Figure 4B of its JAMIA paper. PubMed Central hosts the figure.',
  static: 'paper',
  headline:
    'We average the three BERT-Scores for one fixed QLoRA fine-tune across 300 distinct notes. Each set has 100 notes grouped by input length. Model names give the training lengths. All four models have a 4,096-token window.',
  parts: {
    short: { name: 'BERT-Score · 0–1,024 input tokens', unit: 'score', better: 'higher', group: 'Test notes' },
    medium: {
      name: 'BERT-Score · 1,024–2,048 input tokens',
      unit: 'score',
      better: 'higher',
      group: 'Test notes',
    },
    long: { name: 'BERT-Score · 2,048–4,096 input tokens', unit: 'score', better: 'higher', group: 'Test notes' },
  },
  stats: {
    shortSpread: { name: '0–1,024 tokens, reported ± term', unit: 'score' },
    mediumSpread: { name: '1,024–2,048 tokens, reported ± term', unit: 'score' },
    longSpread: { name: '2,048–4,096 tokens, reported ± term', unit: 'score' },
  },
  async fetch() {
    if (pausedBoard(board)) throw new Error('Automated reads paused pending permission');
    await Promise.all([
      paperChartRows(
        'https://cdn.ncbi.nlm.nih.gov/pmc/blobs/8508/11833472/fdf3daa2c416/ocae312f4.jpg',
        '70d47f3f5777acd2507087a510a1f8f452c9d3212a4944d380bbc3c68e982d9c',
        [],
      ),
    ]);
    return paperChartRows(
      board.feed,
      '4e6beb41be24fb3c2b6f43567fe12963547ee4c8edb5c9fbc8f0667bebd7b511',
      completePaperScores(rows, { kind: 'mean', keys: ['short', 'medium', 'long'] }),
    );
  },
};
export default board;
