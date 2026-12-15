// Parafraseja. Sections 5.1 and 5.2 and BSC model cards for Parafraseja.
// The score is Parafraseja test accuracy. The settings separate supervised fine-tuning and zero-shot or five-shot prompting. The BSC RoBERTa card also reports F1 and a combined score.
// The source digest guards the reviewed values. Recheck the table if it changes.
import { createHash } from 'node:crypto';
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchBytes } from '../lib/util.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';

const feed = 'https://huggingface.co/projecte-aina/roberta-large-ca-paraphrase/raw/34df7f6aa3db3dd99236acaf16703c4d025c2ed6/README.md';
const digest = 'c0d7696d03f35646e3395c75dba8f25a446f6d4105ca4e2139fc6b0908fef67f';
const board: Leaderboard = {
  benchmark: 'parafraseja',
  static: 'paper',
  url: 'https://huggingface.co/projecte-aina/roberta-large-ca-paraphrase/blob/34df7f6aa3db3dd99236acaf16703c4d025c2ed6/README.md',
  feed,
  terms: "The authors publish this results table on huggingface.co. See the linked source for attribution and terms.",
  headline: "The score is Parafraseja test accuracy. The settings separate supervised fine-tuning and zero-shot or five-shot prompting. The BSC RoBERTa card also reports F1 and a combined score.",
  stats: {
    "f1": {"name": "F1", "unit": "%", "better": "higher"},
    "combined": {"name": "Combined score", "unit": "%", "better": "higher"},
  },
  async fetch() {
    const source = await fetchBytes(feed);
    if (createHash('sha256').update(new Uint8Array(source)).digest('hex') !== digest) {
      throw new Error('The source changed. Review the cited table before updating the scores.');
    }
    if (createHash('sha256').update(new Uint8Array(await fetchBytes('https://huggingface.co/BSC-LT/salamandra-7b/raw/0f5fa8e72408190ff526e8917beda21b9da7764f/README.md'))).digest('hex') !== '0e92a9128ab034f7746b398dba27b8a4e0cb4efd816c99ca4221793652b2665a') {
      throw new Error('The supplementary source changed. Review the cited table before updating the scores.');
    }
    if (createHash('sha256').update(new Uint8Array(await fetchBytes('https://huggingface.co/BSC-LT/salamandra-2b/raw/f3a6092c93948fea08ab618388d7b78c40ad63df/README.md'))).digest('hex') !== 'b2281516cec461fa25426dfa0957dfadd02a81c6e08c5fdce905659eeccf005e') {
      throw new Error('The supplementary source changed. Review the cited table before updating the scores.');
    }
    if (createHash('sha256').update(new Uint8Array(await fetchBytes('https://huggingface.co/BSC-LT/salamandra-2b-instruct/raw/66b2be1e98fca5764696c1538f240a78f4b15433/README.md'))).digest('hex') !== '86bf2abca55aa3a671110e0a848057bf0b3f985138a53c3c5d122a9a6744bfd4') {
      throw new Error('The supplementary source changed. Review the cited table before updating the scores.');
    }
    if (createHash('sha256').update(new Uint8Array(await fetchBytes('https://huggingface.co/BSC-LT/salamandra-7b-instruct/raw/a3ed5452fafb3698a0423b1a18bfb5888f4e611b/README.md'))).digest('hex') !== '4b1a4f6bac51c5939b782cddabd563f53fd29f8f0b3c818d778c68e135440d6e') {
      throw new Error('The supplementary source changed. Review the cited table before updating the scores.');
    }
    if (createHash('sha256').update(new Uint8Array(await fetchBytes('https://huggingface.co/BSC-LT/ALIA-40b/raw/27c274f8e88f00275adedb1a60e53039b0f99324/README.md'))).digest('hex') !== 'e3cfa5cf7d67fc0992970f4982d88e3f84b1d02558654402c22c5ed2836461cf') {
      throw new Error('The supplementary source changed. Review the cited table before updating the scores.');
    }
    if (createHash('sha256').update(new Uint8Array(await fetchBytes('https://huggingface.co/BSC-LT/ALIA-40b-instruct-2601/raw/fa2aa4004f542b0d85f5181b48084d3faa46797d/README.md'))).digest('hex') !== '45fafc0b12a0e6f2c656e0800f0afd61904d517824b1db2839588c64179e1778') {
      throw new Error('The supplementary source changed. Review the cited table before updating the scores.');
    }
    const rows: LeaderboardRow[] = [
      {"model": "roberta-large-ca-paraphrase", "score": 86.175, "setting": "Fine-tuned for 5 epochs, selected on development", "link": "https://huggingface.co/projecte-aina/roberta-large-ca-paraphrase/blob/34df7f6aa3db3dd99236acaf16703c4d025c2ed6/README.md#L25", "metrics": {"f1": 86.678, "combined": 86.426}},
      {"model": "salamandra-7b", "score": 65.83, "setting": "Five-shot, LM Evaluation Harness", "link": "https://huggingface.co/BSC-LT/salamandra-7b/blob/0f5fa8e72408190ff526e8917beda21b9da7764f/README.md#L821"},
      {"model": "salamandra-2b", "score": 61.35, "setting": "Five-shot, LM Evaluation Harness", "link": "https://huggingface.co/BSC-LT/salamandra-2b/blob/f3a6092c93948fea08ab618388d7b78c40ad63df/README.md#L822"},
      {"model": "salamandra-2b-instruct", "score": 64.48, "setting": "Zero-shot, LM Evaluation Harness", "link": "https://huggingface.co/BSC-LT/salamandra-2b-instruct/blob/66b2be1e98fca5764696c1538f240a78f4b15433/README.md#L748"},
      {"model": "salamandra-7b-instruct", "score": 66.25, "setting": "Zero-shot, LM Evaluation Harness", "link": "https://huggingface.co/BSC-LT/salamandra-7b-instruct/blob/a3ed5452fafb3698a0423b1a18bfb5888f4e611b/README.md#L748"},
      {"model": "ALIA-40b", "score": 67.8, "setting": "Five-shot, LM Evaluation Harness", "link": "https://huggingface.co/BSC-LT/ALIA-40b/blob/27c274f8e88f00275adedb1a60e53039b0f99324/README.md#L811"},
      {"model": "ALIA-40b-instruct-2601", "score": 36, "setting": "Zero-shot, LM Evaluation Harness", "link": "https://huggingface.co/BSC-LT/ALIA-40b-instruct-2601/blob/fa2aa4004f542b0d85f5181b48084d3faa46797d/README.md#L696"},
    ];
    return checked(rows, 7);
  },
};
export default board;
