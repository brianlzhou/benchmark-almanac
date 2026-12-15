// CatalanQA. Section on extractive QA and the CatalanQA tables in the BSC model cards.
// The score is test F1 in percent. The BSC RoBERTa comparison uses fine-tuned systems. ALIA uses zero-shot prompting with the LM Evaluation Harness.
// The source digest guards the reviewed values. Recheck the table if it changes.
import { createHash } from 'node:crypto';
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchBytes } from '../lib/util.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';

const feed = 'https://huggingface.co/projecte-aina/roberta-base-ca-v2-cased-qa/raw/0aab8019155fea0dc91ee8ba07f1af1652bac30f/README.md';
const digest = '9a38d93cfa2cea4256284e0e9052295d3407a7796554ca0d650bbb3dc3c55b7f';
const board: Leaderboard = {
  benchmark: 'catalanqa',
  static: 'paper',
  url: 'https://huggingface.co/projecte-aina/roberta-base-ca-v2-cased-qa/blob/0aab8019155fea0dc91ee8ba07f1af1652bac30f/README.md',
  feed,
  terms: "The authors publish this results table on huggingface.co. See the linked source for attribution and terms.",
  headline: "The score is test F1 in percent. The BSC RoBERTa comparison uses fine-tuned systems. ALIA uses zero-shot prompting with the LM Evaluation Harness.",
  stats: {
    "em": {"name": "Exact match", "unit": "%", "better": "higher"},
  },
  async fetch() {
    const source = await fetchBytes(feed);
    if (createHash('sha256').update(new Uint8Array(source)).digest('hex') !== digest) {
      throw new Error('The source changed. Review the cited table before updating the scores.');
    }
    if (createHash('sha256').update(new Uint8Array(await fetchBytes('https://huggingface.co/BSC-LT/ALIA-40b-instruct-2601/raw/fa2aa4004f542b0d85f5181b48084d3faa46797d/README.md'))).digest('hex') !== '45fafc0b12a0e6f2c656e0800f0afd61904d517824b1db2839588c64179e1778') {
      throw new Error('The supplementary source changed. Review the cited table before updating the scores.');
    }
    const rows: LeaderboardRow[] = [
      {"model": "roberta-base-ca-v2-cased-qa", "score": 89.5, "setting": "BSC QA comparison", "link": "https://huggingface.co/projecte-aina/roberta-base-ca-v2-cased-qa/blob/0aab8019155fea0dc91ee8ba07f1af1652bac30f/README.md#L137", "metrics": {"em": 76.63}},
      {"model": "roberta-base-ca-cased-qa", "score": 89.17, "setting": "BSC QA comparison", "link": "https://huggingface.co/projecte-aina/roberta-base-ca-v2-cased-qa/blob/0aab8019155fea0dc91ee8ba07f1af1652bac30f/README.md#L138", "metrics": {"em": 77.14}},
      {"model": "mBERT (CatalanQA fine-tune)", "score": 86.9, "setting": "BSC QA comparison", "link": "https://huggingface.co/projecte-aina/roberta-base-ca-v2-cased-qa/blob/0aab8019155fea0dc91ee8ba07f1af1652bac30f/README.md#L139", "metrics": {"em": 74.19}},
      {"model": "XLM-RoBERTa (CatalanQA fine-tune)", "score": 88.17, "setting": "BSC QA comparison", "link": "https://huggingface.co/projecte-aina/roberta-base-ca-v2-cased-qa/blob/0aab8019155fea0dc91ee8ba07f1af1652bac30f/README.md#L140", "metrics": {"em": 75.93}},
      {"model": "ALIA-40b-instruct-2601", "score": 11, "setting": "Zero-shot, LM Evaluation Harness", "link": "https://huggingface.co/BSC-LT/ALIA-40b-instruct-2601/blob/fa2aa4004f542b0d85f5181b48084d3faa46797d/README.md#L687"},
    ];
    return checked(rows, 5);
  },
};
export default board;
