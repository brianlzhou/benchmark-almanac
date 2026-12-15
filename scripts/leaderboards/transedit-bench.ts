// TransEdit-Bench. Table 1 and Table 8.
// We average the English and Chinese Overall scores equally across the two TransEdit-Bench versions. Qwen3-VL-32B judges semantic consistency, perceptual quality and transparency consistency with a checkerboard background.
// The source digest guards the reviewed values. Recheck the table if it changes.
import { createHash } from 'node:crypto';
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchBytes } from '../lib/util.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';

const feed = 'https://aclanthology.org/2026.emnlp-main.2409.pdf';
const digest = '56b324e3ef4fb40b3ee7ecd4f5dbcbd10b108111268a2da688e77693dd893077';
const board: Leaderboard = {
  benchmark: 'transedit-bench',
  static: 'paper',
  url: 'https://aclanthology.org/2026.emnlp-main.2409/',
  feed,
  terms: "The ACL Anthology hosts the paper. See https://aclanthology.org/faq/copyright/ for rights and attribution.",
  headline: "We average the English and Chinese Overall scores equally across the two TransEdit-Bench versions. Qwen3-VL-32B judges semantic consistency, perceptual quality and transparency consistency with a checkerboard background.",
  parts: {
    "en": {"name": "English", "unit": "score", "better": "higher"},
    "zh": {"name": "Chinese", "unit": "score", "better": "higher"},
  },
  stats: {
    "enSc": {"name": "English semantic consistency", "unit": "score", "better": "higher"},
    "enPq": {"name": "English perceptual quality", "unit": "score", "better": "higher"},
    "enTc": {"name": "English transparency consistency", "unit": "score", "better": "higher"},
    "zhSc": {"name": "Chinese semantic consistency", "unit": "score", "better": "higher"},
    "zhPq": {"name": "Chinese perceptual quality", "unit": "score", "better": "higher"},
    "zhTc": {"name": "Chinese transparency consistency", "unit": "score", "better": "higher"},
  },
  async fetch() {
    const source = await fetchBytes(feed);
    if (createHash('sha256').update(new Uint8Array(source)).digest('hex') !== digest) {
      throw new Error('The source changed. Review the cited table before updating the scores.');
    }
    const rows: LeaderboardRow[] = [
      {"model": "AlphaVAE + SDEdit", "score": 1.93, "setting": "Noise injection and denoising", "metrics": {"enSc": 1.64, "enPq": 7.49, "enTc": 5.43, "en": 1.94, "zhSc": 1.46, "zhPq": 7.38, "zhTc": 5.21, "zh": 1.92}},
      {"model": "Editing + Matting", "score": 8.275, "setting": "Solid-color background, editing and matting", "models": ["Editing (Wu et al., 2025a)", "Matting (Zheng et al., 2024)"], "metrics": {"enSc": 8.94, "enPq": 7.68, "enTc": 8.93, "en": 8.3, "zhSc": 8.92, "zhPq": 7.69, "zhTc": 8.85, "zh": 8.25}},
      {"model": "Qwen-Image-Layered 1.5", "score": 8.595, "setting": "Native transparent editing", "metrics": {"enSc": 9.23, "enPq": 7.72, "enTc": 9.45, "en": 8.65, "zhSc": 9.08, "zhPq": 7.72, "zhTc": 9.39, "zh": 8.54}},
    ];
    return checked(rows, 3);
  },
};
export default board;
