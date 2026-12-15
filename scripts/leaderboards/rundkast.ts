// Rundkast. Solberg et al. (NoDaLiDa 2023), Tables 1, 2 and 4 and Section 4.1.
// Word error rate on the 5.9-hour Rundkast test set. Table 4 also gives error rates after removing hesitations and standardizing compounds and acronyms. Whisper uses different text normalization and permits looser transcription.
// The source digest guards the reviewed values. Recheck the table if it changes.
import { createHash } from 'node:crypto';
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchBytes } from '../lib/util.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';

const feed = 'https://aclanthology.org/2023.nodalida-1.51.pdf';
const digest = '7604c0e1fc106214fe8faf5aa4205f45a09e495389a4286cebbe88e8b674c6db';
const board: Leaderboard = {
  benchmark: 'rundkast',
  static: 'paper',
  url: 'https://aclanthology.org/2023.nodalida-1.51/',
  feed,
  terms: "The ACL Anthology hosts the paper. See https://aclanthology.org/faq/copyright/ for rights and attribution.",
  headline: "Word error rate on the 5.9-hour Rundkast test set. Table 4 also gives error rates after removing hesitations and standardizing compounds and acronyms. Whisper uses different text normalization and permits looser transcription.",
  stats: {
    "normalized": {"name": "WER on standardized transcripts", "unit": "%", "better": "lower"},
    "train": {"name": "Training audio", "unit": "hours", "note": "Fine-tuning audio for wav2vec2, total multilingual training audio for Whisper."},
  },
  async fetch() {
    const source = await fetchBytes(feed);
    if (createHash('sha256').update(new Uint8Array(source)).digest('hex') !== digest) {
      throw new Error('The source changed. Review the cited table before updating the scores.');
    }
    const rows: LeaderboardRow[] = [
      {"model": "scribe-project/wav2vec2-large-voxrex-300m-radio", "score": 17.8, "setting": "Greedy, no language model", "params": 0.3, "metrics": {"normalized": 16, "train": 43.6}},
      {"model": "scribe-project/wav2vec2-large-voxrex-300m-radio", "score": 15.3, "setting": "Beam search, NbAiLab 5-gram", "params": 0.3, "metrics": {"normalized": 13.2, "train": 43.6}},
      {"model": "scribe-project/wav2vec2-large-voxrex-300m-stortinget", "score": 24, "setting": "Greedy, no language model", "params": 0.3, "metrics": {"normalized": 21.1, "train": 70.3}},
      {"model": "scribe-project/wav2vec2-large-voxrex-300m-stortinget", "score": 20.5, "setting": "Beam search, NbAiLab 5-gram", "params": 0.3, "metrics": {"normalized": 17, "train": 70.3}},
      {"model": "scribe-project/wav2vec2-large-voxrex-300m-combined-short", "score": 17.2, "setting": "Greedy, no language model", "params": 0.3, "metrics": {"normalized": 15.4, "train": 70.4}},
      {"model": "scribe-project/wav2vec2-large-voxrex-300m-combined-short", "score": 14.6, "setting": "Beam search, NbAiLab 5-gram", "params": 0.3, "metrics": {"normalized": 12.5, "train": 70.4}},
      {"model": "scribe-project/wav2vec2-large-voxrex-300m-combined-long", "score": 15.9, "setting": "Greedy, no language model", "params": 0.3, "metrics": {"normalized": 14.1, "train": 114}},
      {"model": "scribe-project/wav2vec2-large-voxrex-300m-combined-long", "score": 14, "setting": "Beam search, NbAiLab 5-gram", "params": 0.3, "metrics": {"normalized": 11.9, "train": 114}},
      {"model": "Whisper Large (version unspecified)", "score": 25, "setting": "No fine-tuning, basic text and numeral normalization", "params": 1.55, "metrics": {"train": 680000}},
    ];
    return checked(rows, 9);
  },
};
export default board;
