// Baidu Speech Translation Corpus. Tables 5 and 6.
// The score is test BLEU with streaming speech recognition input. Transcript input and development scores appear separately.
// The source digest guards the reviewed values. Recheck the table if it changes.
import { createHash } from 'node:crypto';
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchBytes } from '../lib/util.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';

const feed = 'https://aclanthology.org/2021.autosimtrans-1.5.pdf';
const digest = '9da737c8abc53c8d9d952b2c3afe96fc36afae8dc707766b2d1a3f3519c60437';
const board: Leaderboard = {
  benchmark: 'baidu-speech-translation-corpus',
  static: 'paper',
  url: 'https://aclanthology.org/2021.autosimtrans-1.5/',
  feed,
  terms: "The ACL Anthology hosts the paper. See https://aclanthology.org/faq/copyright/ for rights and attribution.",
  headline: "The score is test BLEU with streaming speech recognition input. Transcript input and development scores appear separately.",
  stats: {
    "transcript": {"name": "Test BLEU with transcripts", "unit": "score", "better": "higher"},
    "dev": {"name": "Development BLEU with ASR", "unit": "score", "better": "higher"},
    "devTranscript": {"name": "Development BLEU with transcripts", "unit": "score", "better": "higher"},
    "AL": {"name": "Test, ASR average lagging", "unit": "score", "better": "lower"},
    "CW": {"name": "Test, ASR consecutive wait", "unit": "score", "better": "lower"},
    "transcriptAL": {"name": "Test, transcripts average lagging", "unit": "score", "better": "lower"},
    "transcriptCW": {"name": "Test, transcripts consecutive wait", "unit": "score", "better": "lower"},
    "devAL": {"name": "Development, ASR average lagging", "unit": "score", "better": "lower"},
    "devCW": {"name": "Development, ASR consecutive wait", "unit": "score", "better": "lower"},
    "devTranscriptAL": {"name": "Development, transcripts average lagging", "unit": "score", "better": "lower"},
    "devTranscriptCW": {"name": "Development, transcripts consecutive wait", "unit": "score", "better": "lower"},
  },
  async fetch() {
    const source = await fetchBytes(feed);
    if (createHash('sha256').update(new Uint8Array(source)).digest('hex') !== digest) {
      throw new Error('The source changed. Review the cited table before updating the scores.');
    }
    const rows: LeaderboardRow[] = [
      {"model": "SMLTA + ERNIE-base + Transformer big", "score": 33.32, "setting": "Full sentence, WMT19", "metrics": {"devTranscript": 20.78, "transcript": 35.13, "dev": 18.22}},
      {"model": "SMLTA + ERNIE-base + Transformer big", "score": 35.71, "setting": "Full sentence, Transcript fine-tuning", "metrics": {"devTranscript": 23.47, "transcript": 41.14, "dev": 19.68}},
      {"model": "SMLTA + ERNIE-base + Transformer big", "score": 36.89, "setting": "Full sentence, ASR fine-tuning", "metrics": {"devTranscript": 22.53, "transcript": 39.23, "dev": 19.82}},
      {"model": "SMLTA + ERNIE-base + Transformer big", "score": 34.12, "setting": "Simultaneous, segmentation threshold 0.5", "metrics": {"AL": 7.28, "CW": 6.75, "transcriptAL": 7.2, "transcriptCW": 6.62, "transcript": 37.54, "devAL": 7.61, "devCW": 6.82, "dev": 19.07, "devTranscriptAL": 7.54, "devTranscriptCW": 6.58, "devTranscript": 21.87}},
      {"model": "SMLTA + ERNIE-base + Transformer big", "score": 35.18, "setting": "Simultaneous, segmentation threshold 0.6", "metrics": {"AL": 8.04, "CW": 7.75, "transcriptAL": 7.94, "transcriptCW": 7.61, "transcript": 38.43, "devAL": 8.42, "devCW": 7.83, "dev": 19.42, "devTranscriptAL": 8.3, "devTranscriptCW": 7.54, "devTranscript": 22.16}},
      {"model": "SMLTA + ERNIE-base + Transformer big", "score": 36.14, "setting": "Simultaneous, segmentation threshold 0.7", "metrics": {"AL": 8.9, "CW": 8.71, "transcriptAL": 8.73, "transcriptCW": 8.58, "transcript": 39.38, "devAL": 9.17, "devCW": 8.8, "dev": 19.78, "devTranscriptAL": 9.31, "devTranscriptCW": 8.64, "devTranscript": 22.76}},
      {"model": "SMLTA + ERNIE-base + Transformer big", "score": 36.35, "setting": "Simultaneous, segmentation threshold 0.8", "metrics": {"AL": 9.93, "CW": 9.88, "transcriptAL": 9.7, "transcriptCW": 9.7, "transcript": 39.69, "devAL": 10.26, "devCW": 9.94, "dev": 20.25, "devTranscriptAL": 10.19, "devTranscriptCW": 9.7, "devTranscript": 23.13}},
      {"model": "SMLTA + ERNIE-base + Transformer big", "score": 36.79, "setting": "Simultaneous, segmentation threshold 0.9", "metrics": {"AL": 10.87, "CW": 10.91, "transcriptAL": 10.74, "transcriptCW": 10.81, "transcript": 40.12, "devAL": 11.08, "devCW": 10.91, "dev": 20.37, "devTranscriptAL": 11, "devTranscriptCW": 10.67, "devTranscript": 23.62}},
    ];
    return checked(rows, 8);
  },
};
export default board;
