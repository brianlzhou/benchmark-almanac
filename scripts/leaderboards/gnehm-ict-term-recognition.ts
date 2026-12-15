// Swiss Job Market Monitor ICT Term Recognition tests NER detection of ICT terms in German Swiss job ads.
// Figure 3 reports five-run mean F1 scores (scaled from 0 to 1 into percent) for BERT-de, jobBERT-de, GBERT, and jobGBERT
// across three training set sizes (full n=1600, half n=800, quarter n=400) evaluated on the held-out 10% test set.
// Because Figure 3 is embedded as a vector/raster chart without tabular PDF text, printed bar labels were transcribed twice
// independently on 2026-12-10 from page 8 of https://aclanthology.org/2022.lrec-1.414.pdf and guarded by the PDF SHA-256.
// SHA-256: 004e5159e47f4168ce569b677741a818b3585f40b1ae3b72937553e4533bc3df
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';
import { chartRows } from '../lib/boards/transcribed-chart.ts';

const PDF_URL = 'https://aclanthology.org/2022.lrec-1.414.pdf';
const SHA256 = '004e5159e47f4168ce569b677741a818b3585f40b1ae3b72937553e4533bc3df';

const board: Leaderboard = {
  benchmark: 'gnehm-ict-term-recognition',
  static: 'paper',
  url: 'https://aclanthology.org/2022.lrec-1.414/',
  feed: `${PDF_URL} (Figure 3 transcribed 2026-12-10)`,
  terms: 'The ACL Anthology publishes the paper under CC BY 4.0 at https://aclanthology.org/2022.lrec-1.414/.',
  async fetch(): Promise<LeaderboardRow[]> {
    return checked(
      await chartRows(PDF_URL, SHA256, [
        { model: 'BERT-de', setting: 'Full training set (n=1600)', trials: 5, score: 86.4 },
        { model: 'jobBERT-de', setting: 'Full training set (n=1600)', trials: 5, score: 88.5 },
        { model: 'GBERT', setting: 'Full training set (n=1600)', trials: 5, score: 88.1 },
        { model: 'jobGBERT', setting: 'Full training set (n=1600)', trials: 5, score: 89.0 },
        { model: 'BERT-de', setting: 'Half training set (n=800)', trials: 5, score: 83.7 },
        { model: 'jobBERT-de', setting: 'Half training set (n=800)', trials: 5, score: 86.5 },
        { model: 'GBERT', setting: 'Half training set (n=800)', trials: 5, score: 86.5 },
        { model: 'jobGBERT', setting: 'Half training set (n=800)', trials: 5, score: 87.3 },
        { model: 'BERT-de', setting: 'Quarter training set (n=400)', trials: 5, score: 81.4 },
        { model: 'jobBERT-de', setting: 'Quarter training set (n=400)', trials: 5, score: 83.7 },
        { model: 'GBERT', setting: 'Quarter training set (n=400)', trials: 5, score: 84.5 },
        { model: 'jobGBERT', setting: 'Quarter training set (n=400)', trials: 5, score: 84.9 },
      ]),
      12,
    );
  },
};

export default board;
