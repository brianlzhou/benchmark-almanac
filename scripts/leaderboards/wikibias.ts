// WIKIBIAS. Zhong et al., Tables 4–8, and Salas-Jimenez et al., Tables 1–5.
// Accuracy on the WikiBias binary sentence classification test. Zhong et al. report 2,104 examples and Salas-Jimenez et al. count 2,098. The scores exclude separate tagging and rewriting tasks.
// The source digest guards the reviewed values. Recheck the table if it changes.
import { createHash } from 'node:crypto';
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchBytes } from '../lib/util.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';

const feed = 'https://aclanthology.org/2021.findings-emnlp.155.pdf';
const digest = '0af5bdb63d393ffae66f9d6de2b056f2247eb8359bb14fb40350db045adf9b51';
const board: Leaderboard = {
  benchmark: 'wikibias',
  static: 'paper',
  url: 'https://aclanthology.org/2021.findings-emnlp.155/',
  feed,
  terms: "The ACL Anthology hosts the paper. See https://aclanthology.org/faq/copyright/ for rights and attribution.",
  headline: "Accuracy on the WikiBias binary sentence classification test. Zhong et al. report 2,104 examples and Salas-Jimenez et al. count 2,098. The scores exclude separate tagging and rewriting tasks.",
  stats: {
    "precision": {"name": "Precision", "unit": "%", "better": "higher"},
    "recall": {"name": "Recall", "unit": "%", "better": "higher"},
    "f1": {"name": "F1", "unit": "%", "better": "higher"},
    "tagExact": {"name": "Tagging · exact F1", "unit": "%", "better": "higher"},
    "tagPartial": {"name": "Tagging · partial F1", "unit": "%", "better": "higher"},
    "autoTime": {"name": "Average training time per Trainauto epoch", "unit": "hours", "better": "lower"},
    "manualTime": {"name": "Average training time per Trainmanual epoch", "unit": "minutes", "better": "lower"},
  },
  async fetch() {
    const source = await fetchBytes(feed);
    if (createHash('sha256').update(new Uint8Array(source)).digest('hex') !== digest) {
      throw new Error('The source changed. Review the cited table before updating the scores.');
    }
    if (createHash('sha256').update(new Uint8Array(await fetchBytes('https://aclanthology.org/2024.wikinlp-1.10.pdf'))).digest('hex') !== 'f0733e9943353d35e31269f1ffe09678163cbb0027fe82104dcce725d2aeda4a') {
      throw new Error('The supplementary source changed. Review the cited table before updating the scores.');
    }
    const rows: LeaderboardRow[] = [
      {"model": "BERT-base-uncased (WikiBias fine-tune)", "score": 68.1, "setting": "Trainmanual · Zhong et al.", "trials": 3, "metrics": {"precision": 70.2, "recall": 38.6, "f1": 52.1, "manualTime": 5}, "link": "https://aclanthology.org/2021.findings-emnlp.155.pdf#page=6"},
      {"model": "BERT-base-uncased (WikiBias fine-tune)", "score": 71.8, "setting": "Trainauto · Zhong et al.", "trials": 3, "metrics": {"precision": 63.6, "recall": 67.1, "f1": 65.2, "autoTime": 2}, "link": "https://aclanthology.org/2021.findings-emnlp.155.pdf#page=6"},
      {"model": "BERT-base-uncased (WikiBias fine-tune)", "score": 73, "setting": "Trainauto then Trainmanual · Zhong et al.", "trials": 3, "metrics": {"precision": 68, "recall": 63.9, "f1": 65.8, "autoTime": 2, "manualTime": 5}, "link": "https://aclanthology.org/2021.findings-emnlp.155.pdf#page=6"},
      {"model": "BERT-base-uncased (WikiBias fine-tune)", "score": 69.9, "setting": "Trainauto · remove 5% of positive labels with lowest confidence · Zhong et al.", "trials": 3, "metrics": {"precision": 61.6, "recall": 68.5, "f1": 65, "autoTime": 2}, "link": "https://aclanthology.org/2021.findings-emnlp.155.pdf#page=6"},
      {"model": "BERT-base-uncased (WikiBias fine-tune)", "score": 70, "setting": "Trainauto · remove 10% of positive labels with lowest confidence · Zhong et al.", "trials": 3, "metrics": {"precision": 62, "recall": 72.6, "f1": 66.3, "autoTime": 2}, "link": "https://aclanthology.org/2021.findings-emnlp.155.pdf#page=6"},
      {"model": "Joint Model", "score": 71.2, "setting": "Trainauto · Zhong et al.", "trials": 3, "metrics": {"tagExact": 47, "tagPartial": 55, "f1": 66.3}, "link": "https://aclanthology.org/2021.findings-emnlp.155.pdf#page=6"},
      {"model": "Joint Model-LING", "score": 71.9, "setting": "Trainauto · Zhong et al.", "trials": 3, "metrics": {"tagExact": 47.7, "tagPartial": 56, "f1": 67}, "link": "https://aclanthology.org/2021.findings-emnlp.155.pdf#page=6"},
      {"model": "DBias", "score": 54, "setting": "DistilBERT · Salas-Jimenez et al.", "metrics": {"precision": 65, "recall": 54, "f1": 57}, "link": "https://aclanthology.org/2024.wikinlp-1.10.pdf#page=3"},
      {"model": "DestilRoberta", "score": 72, "setting": "Sentence · Salas-Jimenez et al.", "metrics": {"precision": 63, "recall": 61, "f1": 62}, "link": "https://aclanthology.org/2024.wikinlp-1.10.pdf#page=3"},
      {"model": "DestilRoberta", "score": 61, "setting": "Sentence and mask · Salas-Jimenez et al.", "metrics": {"precision": 59, "recall": 61, "f1": 65}, "link": "https://aclanthology.org/2024.wikinlp-1.10.pdf#page=3"},
      {"model": "DestilRoberta", "score": 70, "setting": "Framing and demographic training labels · Salas-Jimenez et al.", "metrics": {"precision": 67, "recall": 69, "f1": 68}, "link": "https://aclanthology.org/2024.wikinlp-1.10.pdf#page=4"},
      {"model": "DestilRoberta", "score": 68, "setting": "Epistemological training labels only · Salas-Jimenez et al.", "metrics": {"precision": 53, "recall": 56, "f1": 51}, "link": "https://aclanthology.org/2024.wikinlp-1.10.pdf#page=4"},
      {"model": "DestilRoberta", "score": 70, "setting": "Framing training labels only · Salas-Jimenez et al.", "metrics": {"precision": 68, "recall": 70, "f1": 69}, "link": "https://aclanthology.org/2024.wikinlp-1.10.pdf#page=4"},
      {"model": "SVC", "score": 66, "setting": "Linguistic features and class weighting · Salas-Jimenez et al.", "metrics": {"precision": 61, "recall": 60, "f1": 60}, "link": "https://aclanthology.org/2024.wikinlp-1.10.pdf#page=5"},
      {"model": "Gemma", "score": 50, "setting": "Zero-shot · Salas-Jimenez et al.", "metrics": {"precision": 52, "recall": 52, "f1": 50}, "link": "https://aclanthology.org/2024.wikinlp-1.10.pdf#page=5"},
      {"model": "Gemma", "score": 64, "setting": "One-shot · framing example · Salas-Jimenez et al.", "metrics": {"precision": 63, "recall": 62, "f1": 62}, "link": "https://aclanthology.org/2024.wikinlp-1.10.pdf#page=5"},
      {"model": "Gemma", "score": 46, "setting": "Few-shot · one example per class · Salas-Jimenez et al.", "metrics": {"precision": 22, "recall": 22, "f1": 22}, "link": "https://aclanthology.org/2024.wikinlp-1.10.pdf#page=5"},
      {"model": "GPT-4o", "score": 40, "setting": "Zero-shot · Salas-Jimenez et al.", "metrics": {"precision": 46, "recall": 48, "f1": 36}, "link": "https://aclanthology.org/2024.wikinlp-1.10.pdf#page=5"},
      {"model": "GPT-4o", "score": 60, "setting": "One-shot · framing example · Salas-Jimenez et al.", "metrics": {"precision": 55, "recall": 51, "f1": 40}, "link": "https://aclanthology.org/2024.wikinlp-1.10.pdf#page=5"},
      {"model": "GPT-4o", "score": 38, "setting": "Few-shot · one example per class · Salas-Jimenez et al.", "metrics": {"precision": 40, "recall": 41, "f1": 34}, "link": "https://aclanthology.org/2024.wikinlp-1.10.pdf#page=5"},
    ];
    return checked(rows, 20);
  },
};
export default board;
