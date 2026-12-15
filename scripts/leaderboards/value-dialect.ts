// VALUE. Tables 4–7.
// We average seven scores on the synthetic AAVE test with equal weight. CoLA uses Matthews correlation and STS-B uses Pearson–Spearman correlation, each scaled by 100. The other five tasks use accuracy. All runs adapt RoBERTa-base.
// The source digest guards the reviewed values. Recheck the table if it changes.
import { createHash } from 'node:crypto';
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchBytes } from '../lib/util.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';

const feed = 'https://aclanthology.org/2022.acl-long.258.pdf';
const digest = '385d8483ae770de6f9c16cbcadf6cac28a453324d43e7a100cd6c36714dd1375';
const board: Leaderboard = {
  benchmark: 'value-dialect',
  static: 'paper',
  url: 'https://aclanthology.org/2022.acl-long.258/',
  feed,
  terms: "The ACL Anthology hosts the paper. See https://aclanthology.org/faq/copyright/ for rights and attribution.",
  headline: "We average seven scores on the synthetic AAVE test with equal weight. CoLA uses Matthews correlation and STS-B uses Pearson–Spearman correlation, each scaled by 100. The other five tasks use accuracy. All runs adapt RoBERTa-base.",
  parts: {
    "cola": {"name": "CoLA · Matthews correlation × 100", "unit": "%", "better": "higher", "group": "Synthetic AAVE"},
    "mnli": {"name": "MNLI · accuracy", "unit": "%", "better": "higher", "group": "Synthetic AAVE"},
    "qnli": {"name": "QNLI · accuracy", "unit": "%", "better": "higher", "group": "Synthetic AAVE"},
    "rte": {"name": "RTE · accuracy", "unit": "%", "better": "higher", "group": "Synthetic AAVE"},
    "sst2": {"name": "SST-2 · accuracy", "unit": "%", "better": "higher", "group": "Synthetic AAVE"},
    "stsB": {"name": "STS-B · Pearson–Spearman × 100", "unit": "%", "better": "higher", "group": "Synthetic AAVE"},
    "qqp": {"name": "QQP · accuracy", "unit": "%", "better": "higher", "group": "Synthetic AAVE"},
  },
  stats: {
    "saeMean": {"name": "Seven-task SAE mean", "unit": "%", "better": "higher"},
    "saeCola": {"name": "SAE · CoLA · Matthews correlation × 100", "unit": "%", "better": "higher"},
    "morphCola": {"name": "Synthetic morphosyntax only · CoLA · Matthews correlation × 100", "unit": "%", "better": "higher"},
    "saeMnli": {"name": "SAE · MNLI · accuracy", "unit": "%", "better": "higher"},
    "morphMnli": {"name": "Synthetic morphosyntax only · MNLI · accuracy", "unit": "%", "better": "higher"},
    "goldMnli": {"name": "Gold test · MNLI · accuracy", "unit": "%", "better": "higher"},
    "saeQnli": {"name": "SAE · QNLI · accuracy", "unit": "%", "better": "higher"},
    "morphQnli": {"name": "Synthetic morphosyntax only · QNLI · accuracy", "unit": "%", "better": "higher"},
    "goldQnli": {"name": "Gold test · QNLI · accuracy", "unit": "%", "better": "higher"},
    "saeRte": {"name": "SAE · RTE · accuracy", "unit": "%", "better": "higher"},
    "morphRte": {"name": "Synthetic morphosyntax only · RTE · accuracy", "unit": "%", "better": "higher"},
    "goldRte": {"name": "Gold test · RTE · accuracy", "unit": "%", "better": "higher"},
    "saeSst2": {"name": "SAE · SST-2 · accuracy", "unit": "%", "better": "higher"},
    "morphSst2": {"name": "Synthetic morphosyntax only · SST-2 · accuracy", "unit": "%", "better": "higher"},
    "goldSst2": {"name": "Gold test · SST-2 · accuracy", "unit": "%", "better": "higher"},
    "saeStsB": {"name": "SAE · STS-B · Pearson–Spearman × 100", "unit": "%", "better": "higher"},
    "morphStsB": {"name": "Synthetic morphosyntax only · STS-B · Pearson–Spearman × 100", "unit": "%", "better": "higher"},
    "goldStsB": {"name": "Gold test · STS-B · Pearson–Spearman × 100", "unit": "%", "better": "higher"},
    "saeQqp": {"name": "SAE · QQP · accuracy", "unit": "%", "better": "higher"},
    "morphQqp": {"name": "Synthetic morphosyntax only · QQP · accuracy", "unit": "%", "better": "higher"},
    "goldQqp": {"name": "Gold test · QQP · accuracy", "unit": "%", "better": "higher"},
  },
  async fetch() {
    const source = await fetchBytes(feed);
    if (createHash('sha256').update(new Uint8Array(source)).digest('hex') !== digest) {
      throw new Error('The source changed. Review the cited table before updating the scores.');
    }
    const rows: LeaderboardRow[] = [
      {"model": "RoBERTa-base (VALUE experiments)", "score": 81.1429, "setting": "SAE (GLUE)", "params": 0.125, "trials": 3, "metrics": {"morphCola": 55.7, "saeCola": 56.3, "cola": 55.6, "morphMnli": 83, "goldMnli": 82.1, "saeMnli": 83.6, "mnli": 82.8, "morphQnli": 92, "goldQnli": 91.2, "saeQnli": 92.8, "qnli": 91.4, "morphRte": 66.4, "goldRte": 67.6, "saeRte": 66.4, "rte": 67.8, "morphSst2": 93.2, "goldSst2": 92, "saeSst2": 94.6, "sst2": 92.4, "morphStsB": 88.3, "goldStsB": 88.2, "saeStsB": 89.4, "stsB": 88.5, "morphQqp": 89.8, "goldQqp": 89.2, "saeQqp": 90.9, "qqp": 89.5, "saeMean": 82.0}},
      {"model": "RoBERTa-base (VALUE experiments)", "score": 81.2429, "setting": "AAVE Morph.", "params": 0.125, "trials": 3, "metrics": {"morphCola": 56, "saeCola": 56.3, "cola": 55.4, "morphMnli": 83.3, "goldMnli": 82.3, "saeMnli": 82.2, "mnli": 82.5, "morphQnli": 92.6, "goldQnli": 91.2, "saeQnli": 92.5, "qnli": 91.2, "morphRte": 68.2, "goldRte": 68.8, "saeRte": 68.9, "rte": 69.7, "morphSst2": 94.3, "goldSst2": 92.1, "saeSst2": 94, "sst2": 92.3, "morphStsB": 88.9, "goldStsB": 88.2, "saeStsB": 89.1, "stsB": 88, "morphQqp": 90.2, "goldQqp": 89.3, "saeQqp": 90.1, "qqp": 89.6, "saeMean": 81.8714}},
      {"model": "RoBERTa-base (VALUE experiments)", "score": 81.3429, "setting": "AAVE (VALUE)", "params": 0.125, "trials": 3, "metrics": {"morphCola": 55.6, "saeCola": 56.2, "cola": 55.8, "morphMnli": 83.2, "goldMnli": 82.9, "saeMnli": 83.1, "mnli": 83.5, "morphQnli": 92.4, "goldQnli": 91.8, "saeQnli": 92.5, "qnli": 91.8, "morphRte": 66.1, "goldRte": 67.3, "saeRte": 67.1, "rte": 67.2, "morphSst2": 93.8, "goldSst2": 92.8, "saeSst2": 94, "sst2": 93, "morphStsB": 88.7, "goldStsB": 88.3, "saeStsB": 88.8, "stsB": 88.3, "morphQqp": 89.6, "goldQqp": 89.6, "saeQqp": 90.3, "qqp": 89.8, "saeMean": 81.7143}},
      {"model": "RoBERTa-base (VALUE experiments)", "score": 82.0571, "setting": "SAE + AAVE", "params": 0.125, "trials": 3, "metrics": {"morphCola": 56.2, "saeCola": 57.8, "cola": 56.5, "morphMnli": 83.6, "goldMnli": 83.3, "saeMnli": 83.8, "mnli": 83.6, "morphQnli": 92.5, "goldQnli": 92, "saeQnli": 92.8, "qnli": 92.3, "morphRte": 68.9, "goldRte": 67.6, "saeRte": 68.6, "rte": 69.1, "morphSst2": 94.5, "goldSst2": 93.2, "saeSst2": 94.8, "sst2": 93.9, "morphStsB": 89, "goldStsB": 88.5, "saeStsB": 89.2, "stsB": 88.9, "morphQqp": 90.3, "goldQqp": 89.8, "saeQqp": 90.8, "qqp": 90.1, "saeMean": 82.5429}},
      {"model": "RoBERTa-base (VALUE experiments)", "score": 63.5571, "setting": "Prefix tuning on frozen SAE models", "params": 0.125, "metrics": {"saeCola": 17, "cola": 17.1, "saeMnli": 82.1, "mnli": 81.5, "saeQnli": 86.7, "qnli": 86, "saeRte": 54.5, "rte": 54.1, "saeSst2": 94.6, "sst2": 93.1, "saeStsB": 27.8, "stsB": 25.1, "saeQqp": 88.7, "qqp": 88, "saeMean": 64.4857}},
    ];
    return checked(rows, 5);
  },
};
export default board;
