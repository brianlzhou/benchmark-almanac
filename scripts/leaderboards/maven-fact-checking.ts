// MAVEN (Fact-Checking). Tables 1 and 2, Figures 5 and 6 and section 6.5.
// The score is verdict accuracy on MAVEN with Qwen3-Max. The other measures include macro F1 and explanation ratings on a five-point scale.
// The source digest guards the reviewed values. Recheck the table if it changes.
import { createHash } from 'node:crypto';
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchBytes } from '../lib/util.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';

const feed = 'https://aclanthology.org/2026.emnlp-main.1207.pdf';
const digest = 'd32d8157b5a2cdfe7f39ba85bc7146fdfce1bbad197dfd494619a63823827a65';
const board: Leaderboard = {
  benchmark: 'maven-fact-checking',
  static: 'paper',
  url: 'https://aclanthology.org/2026.emnlp-main.1207/',
  feed,
  terms: "The ACL Anthology hosts the paper. See https://aclanthology.org/faq/copyright/ for rights and attribution.",
  headline: "The score is verdict accuracy on MAVEN with Qwen3-Max. The other measures include macro F1 and explanation ratings on a five-point scale.",
  harnesses: "system",
  stats: {
    "p": {"name": "Macro precision", "unit": "%", "better": "higher"},
    "r": {"name": "Macro recall", "unit": "%", "better": "higher"},
    "f": {"name": "Macro F1", "unit": "%", "better": "higher"},
    "correctness": {"name": "Correctness", "unit": "rating", "better": "higher"},
    "completeness": {"name": "Completeness", "unit": "rating", "better": "higher"},
    "faithfulness": {"name": "Faithfulness", "unit": "rating", "better": "higher"},
    "coherence": {"name": "Coherence", "unit": "rating", "better": "higher"},
    "clarity": {"name": "Clarity", "unit": "rating", "better": "higher"},
    "overall": {"name": "Overall explanation quality", "unit": "rating", "better": "higher"},
    "fvr": {"name": "Faithful verification rate", "unit": "%", "better": "higher"},
    "uar": {"name": "Ungrounded accuracy rate", "unit": "%", "better": "lower"},
    "coer": {"name": "Coherent error rate", "unit": "%", "better": "lower"},
    "cer": {"name": "Compound error rate", "unit": "%", "better": "lower"},
  },
  async fetch() {
    const source = await fetchBytes(feed);
    if (createHash('sha256').update(new Uint8Array(source)).digest('hex') !== digest) {
      throw new Error('The source changed. Review the cited table before updating the scores.');
    }
    const rows: LeaderboardRow[] = [
      {"model": "Qwen3-Max (snapshot unspecified)", "score": 62.7, "setting": "Zero-shot", "metrics": {"p": 57.3, "r": 58.42, "f": 57.5, "correctness": 3.31, "completeness": 3.13, "faithfulness": 3.54, "coherence": 4.23, "clarity": 4.5, "overall": 3.74, "fvr": 57.6, "uar": 5.1, "coer": 12.2, "cer": 25.1}},
      {"model": "Qwen3-Max (snapshot unspecified)", "score": 64.56, "setting": "Zero-shot with thinking", "metrics": {"p": 59.94, "r": 61.89, "f": 60.36, "correctness": 3.35, "completeness": 3.16, "faithfulness": 3.48, "coherence": 4.27, "clarity": 4.54, "overall": 3.76, "fvr": 58.8, "uar": 5.8, "coer": 10.2, "cer": 25.2}},
      {"model": "Qwen3-Max (snapshot unspecified)", "score": 61.27, "setting": "Chain of thought", "metrics": {"p": 54.36, "r": 54.29, "f": 54.28, "correctness": 3.24, "completeness": 3.07, "faithfulness": 3.33, "coherence": 4.18, "clarity": 4.43, "overall": 3.65, "fvr": 54.8, "uar": 6.6, "coer": 12.2, "cer": 26.4}},
      {"model": "Qwen3-Max (snapshot unspecified)", "score": 64.3, "setting": "Self-refinement", "harness": "Self-Refine", "metrics": {"p": 60.09, "r": 59.39, "f": 59.58, "correctness": 3.18, "completeness": 3.11, "faithfulness": 3.3, "coherence": 4.12, "clarity": 4.39, "overall": 3.62, "fvr": 55.1, "uar": 9.2, "coer": 10.2, "cer": 25.5}},
      {"model": "Qwen3-Max (snapshot unspecified)", "score": 67.17, "setting": "Up to 5 rounds", "harness": "Multi-Agent Debate", "metrics": {"p": 67.42, "r": 60.65, "f": 62.46, "correctness": 3.11, "completeness": 2.9, "faithfulness": 3.17, "coherence": 4.22, "clarity": 4.49, "overall": 3.58, "fvr": 56.7, "uar": 10.5, "coer": 8.5, "cer": 24.3}},
      {"model": "Qwen3-Max (snapshot unspecified)", "score": 64.73, "setting": "Without adversarial collection", "harness": "ArgCheck", "metrics": {"p": 61.45, "r": 63.09, "f": 61.64}},
      {"model": "Qwen3-Max (snapshot unspecified)", "score": 71.05, "setting": "Without argumentation", "harness": "ArgCheck", "metrics": {"p": 68.59, "r": 62.66, "f": 64.16}},
      {"model": "Qwen3-Max (snapshot unspecified)", "score": 73.25, "setting": "Up to 5 rounds", "harness": "ArgCheck", "metrics": {"p": 69.32, "r": 66.92, "f": 67.85, "correctness": 3.72, "completeness": 3.71, "faithfulness": 4.03, "coherence": 4.37, "clarity": 4.55, "overall": 4.07, "fvr": 67.8, "uar": 5.5, "coer": 12.1, "cer": 14.6}},
      {"model": "Qwen3-Max (snapshot unspecified)", "score": 68.19, "setting": "1 round", "harness": "ArgCheck"},
      {"model": "Qwen3-Max (snapshot unspecified)", "score": 72.15, "setting": "2 rounds", "harness": "ArgCheck"},
    ];
    return checked(rows, 10);
  },
};
export default board;
