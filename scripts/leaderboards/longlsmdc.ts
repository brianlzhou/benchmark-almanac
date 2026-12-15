// LongLSMDC. Tables 2 to 7, Figure 5 and sections 5.1 to 5.2.
// The score is joint Stage 1 and 2 CIDEr on LongLSMDC. The authors score predicted windows that match reference narration with temporal IoU above 0.3. Ground-truth window scores use a separate protocol.
// The source digest guards the reviewed values. Recheck the table if it changes.
import { createHash } from 'node:crypto';
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchBytes } from '../lib/util.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';

const feed = 'https://aclanthology.org/2026.emnlp-main.432.pdf';
const digest = '137ef954281abcdd2316434c723773744ff028fbafa61e4576b41b5973645621';
const board: Leaderboard = {
  benchmark: 'longlsmdc',
  static: 'paper',
  url: 'https://aclanthology.org/2026.emnlp-main.432/',
  feed,
  terms: "The ACL Anthology hosts the paper. See https://aclanthology.org/faq/copyright/ for rights and attribution.",
  headline: "The score is joint Stage 1 and 2 CIDEr on LongLSMDC. The authors score predicted windows that match reference narration with temporal IoU above 0.3. Ground-truth window scores use a separate protocol.",
  stats: {
    "action": {"name": "Action Score", "unit": "score", "better": "higher"},
    "gtC": {"name": "Ground-truth window CIDEr", "unit": "score", "better": "higher"},
    "gtAction": {"name": "Ground-truth window Action Score", "unit": "score", "better": "higher"},
    "retrieval": {"name": "Recall at 1/5", "unit": "%", "better": "higher"},
    "gtRetrieval": {"name": "Ground-truth window recall at 1/5", "unit": "%", "better": "higher"},
    "sd": {"name": "CIDEr standard deviation", "unit": "score"},
    "gtSd": {"name": "Ground-truth window CIDEr standard deviation", "unit": "score"},
    "llm": {"name": "Ground-truth window LLM evaluation", "unit": "score", "better": "higher"},
  },
  async fetch() {
    const source = await fetchBytes(feed);
    if (createHash('sha256').update(new Uint8Array(source)).digest('hex') !== digest) {
      throw new Error('The source changed. Review the cited table before updating the scores.');
    }
    const rows: LeaderboardRow[] = [
      {"model": "AutoAD-Zero", "score": 5.1, "setting": "Training-free generator", "metrics": {"action": 20.7, "retrieval": 23.4, "gtC": 14.2, "gtRetrieval": 31.3}},
      {"model": "Qwen2.5-VL-7B (LongLSMDC SFT)", "score": 21.7, "setting": "LoRA, supervised loss", "metrics": {"action": 38.8, "retrieval": 37.3, "gtC": 30.1, "gtAction": 41.7, "gtRetrieval": 43.8}},
      {"model": "Qwen2.5-VL-7B + Cue2Narrate", "score": 22.2, "setting": "LoRA, supervised and contrastive losses", "metrics": {"action": 38.3, "retrieval": 37, "gtC": 32.5, "gtAction": 40.9, "gtRetrieval": 43.3, "llm": 2.43}},
      {"model": "Qwen3-VL-8B (LongLSMDC SFT)", "score": 23.8, "setting": "LoRA, supervised loss", "trials": 3, "metrics": {"action": 39.4, "retrieval": 39.3, "gtC": 36, "gtAction": 42, "gtRetrieval": 46.8, "gtSd": 0.3, "sd": 0.2}},
      {"model": "Qwen3-VL-8B + Cue2Narrate", "score": 25.2, "setting": "LoRA, supervised and contrastive losses", "trials": 3, "metrics": {"action": 40.2, "retrieval": 40.1, "gtC": 37.3, "gtAction": 42.6, "gtRetrieval": 47, "gtSd": 0.2, "sd": 0.1, "llm": 2.68}},
    ];
    return checked(rows, 5);
  },
};
export default board;
