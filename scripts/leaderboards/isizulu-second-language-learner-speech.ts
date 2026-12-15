// IsiZulu Second Language Learner Speech Corpus. Fort and Tyers, Interspeech 2025, Tables 3 and 4.
// The score is the true negative rate on mispronounced or deleted phonemes in the student recordings. The authors measure insertion precision separately and exclude tone errors.
// The source digest guards the reviewed values. Recheck the table if it changes.
import { createHash } from 'node:crypto';
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchBytes } from '../lib/util.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';

const feed = 'https://www.isca-archive.org/interspeech_2025/fort25_interspeech.pdf';
const digest = 'ada6f98045ba930be437c40618e001ba13a4532c399ef1acee8404c722f33a57';
const board: Leaderboard = {
  benchmark: 'isizulu-second-language-learner-speech',
  static: 'paper',
  url: 'https://www.isca-archive.org/interspeech_2025/fort25_interspeech.pdf',
  feed,
  terms: "The ISCA Archive hosts this Interspeech paper. See the paper for rights and attribution.",
  headline: "The score is the true negative rate on mispronounced or deleted phonemes in the student recordings. The authors measure insertion precision separately and exclude tone errors.",
  host: "Fort and Tyers",
  stats: {
    "far": {"name": "False acceptance rate", "unit": "%", "better": "lower"},
    "frr": {"name": "False rejection rate", "unit": "%", "better": "lower"},
    "suggested": {"name": "Suggested insertions", "unit": "count"},
    "correct": {"name": "Correct insertions", "unit": "count"},
    "precision": {"name": "Insertion precision", "unit": "%", "better": "higher"},
  },
  async fetch() {
    const source = await fetchBytes(feed);
    if (createHash('sha256').update(new Uint8Array(source)).digest('hex') !== digest) {
      throw new Error('The source changed. Review the cited table before updating the scores.');
    }
    const rows: LeaderboardRow[] = [
      {"model": "Wav2Vec2-BERT (L2 fine-tune)", "score": 65.1, "setting": "Teacher recordings", "metrics": {"far": 2.2, "frr": 16.1, "suggested": 2549, "correct": 402, "precision": 15.8}},
      {"model": "Wav2Vec2-BERT (NCHLT fine-tune)", "score": 50.8, "setting": "NCHLT clean", "metrics": {"far": 3.1, "frr": 7, "suggested": 3700, "correct": 434, "precision": 11.7}},
      {"model": "Wav2Vec2-BERT (L2+NCHLT fine-tune)", "score": 48.6, "setting": "Teacher recordings and NCHLT clean", "metrics": {"far": 3.2, "frr": 9.7, "suggested": 2265, "correct": 393, "precision": 17.4}},
    ];
    return checked(rows, 3);
  },
};
export default board;
