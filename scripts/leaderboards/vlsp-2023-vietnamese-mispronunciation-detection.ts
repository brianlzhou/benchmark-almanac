// Nguyen et al., Interspeech 2024, Table 2. Tables 3–8 report follow-up experiments.
import type { Leaderboard } from './types.ts';
import { pdfText } from '../lib/boards/pdf-text.ts';

const feed = 'https://www.isca-archive.org/interspeech_2024/nguyen24b_interspeech.pdf';
const board: Leaderboard = {
  benchmark: 'vlsp-2023-vietnamese-mispronunciation-detection', feed, url: feed, static: 'paper',
  terms: 'The winning team reproduces the final private test standings in Table 2 of its public Interspeech paper.',
  headline: 'F1 on the VLSP 2023 private test set for Vietnamese mispronunciation detection. Systems are named by their teams.',
  stats: {
    precision: {name: 'Precision', unit: '%', better: 'higher'},
    recall: {name: 'Recall', unit: '%', better: 'higher'},
  },
  async fetch() {
    const src = await pdfText(feed);
    const page = src.split('\f').find(p => p.includes('Table 2: Competition Results on Private Test'));
    if (!page || !page.replace(/\s+/g, ' ').includes('Team Name F1 Precision Recall')) {
      throw new Error('Missing VLSP private leaderboard');
    }
    const matches = [...page.matchAll(/\b([1-5])\s+(\w+)(?: \(our\))?\s+(\d+\.\d{2})\s+(\d+\.\d{2})\s+(\d+\.\d{2})[ \t]*$/gm)];
    if (matches.length !== 5) throw new Error('Incomplete VLSP final results');
    return matches.map(([,rank,team,f1,precision,recall],i) => {
      if (Number(rank) !== i + 1) throw new Error('VLSP final rankings changed');
      return { model: team, submitter: team, score: +f1, metrics: {precision: +precision, recall: +recall} };
    });
  },
};
export default board;
