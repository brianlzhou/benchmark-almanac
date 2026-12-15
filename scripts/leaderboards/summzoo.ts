// SummZoo. Tables 2 to 7, 9 and 10.
// Scores are the authors’ average ROUGE-2 F1 across all eight SummZoo tasks on a 0 to 100 scale. Tuning results average five sample sets. For MultiNews and arXiv the 1-shot demonstration includes only the example summary.
// The source digest guards the reviewed values. Recheck the table if it changes.
import { createHash } from 'node:crypto';
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchBytes } from '../lib/util.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';

const feed = 'https://aclanthology.org/2023.acl-long.718.pdf';
const digest = 'f15c108c0a2aee1957db935b16bd38ebb4f98b67b0c192c9db8648b0d9b48b0a';
const board: Leaderboard = {
  benchmark: 'summzoo',
  static: 'paper',
  url: 'https://aclanthology.org/2023.acl-long.718/',
  feed,
  terms: "The ACL Anthology hosts the paper. See https://aclanthology.org/faq/copyright/ for rights and attribution.",
  headline: "Scores are the authors’ average ROUGE-2 F1 across all eight SummZoo tasks on a 0 to 100 scale. Tuning results average five sample sets. For MultiNews and arXiv the 1-shot demonstration includes only the example summary.",
  parts: {
    "multinewsR2": {"name": "MultiNews", "unit": "score", "better": "higher"},
    "xsumR2": {"name": "XSum", "unit": "score", "better": "higher"},
    "arxivR2": {"name": "arXiv", "unit": "score", "better": "higher"},
    "wikihowR2": {"name": "WikiHow", "unit": "score", "better": "higher"},
    "redditTIFUR2": {"name": "Reddit-TIFU", "unit": "score", "better": "higher"},
    "dialogsumR2": {"name": "DialogSum", "unit": "score", "better": "higher"},
    "samsumR2": {"name": "SAMSum", "unit": "score", "better": "higher"},
    "qmsumR2": {"name": "QMSum", "unit": "score", "better": "higher"},
  },
  stats: {
    "multinewsR1": {"name": "MultiNews ROUGE-1", "unit": "score", "better": "higher"},
    "multinewsR1Sd": {"name": "MultiNews ROUGE-1 SD", "unit": "score", "better": "lower"},
    "multinewsR2Sd": {"name": "MultiNews ROUGE-2 SD", "unit": "score", "better": "lower"},
    "multinewsRL": {"name": "MultiNews ROUGE-L", "unit": "score", "better": "higher"},
    "multinewsRLSd": {"name": "MultiNews ROUGE-L SD", "unit": "score", "better": "lower"},
    "xsumR1": {"name": "XSum ROUGE-1", "unit": "score", "better": "higher"},
    "xsumR1Sd": {"name": "XSum ROUGE-1 SD", "unit": "score", "better": "lower"},
    "xsumR2Sd": {"name": "XSum ROUGE-2 SD", "unit": "score", "better": "lower"},
    "xsumRL": {"name": "XSum ROUGE-L", "unit": "score", "better": "higher"},
    "xsumRLSd": {"name": "XSum ROUGE-L SD", "unit": "score", "better": "lower"},
    "arxivR1": {"name": "arXiv ROUGE-1", "unit": "score", "better": "higher"},
    "arxivR1Sd": {"name": "arXiv ROUGE-1 SD", "unit": "score", "better": "lower"},
    "arxivR2Sd": {"name": "arXiv ROUGE-2 SD", "unit": "score", "better": "lower"},
    "arxivRL": {"name": "arXiv ROUGE-L", "unit": "score", "better": "higher"},
    "arxivRLSd": {"name": "arXiv ROUGE-L SD", "unit": "score", "better": "lower"},
    "wikihowR1": {"name": "WikiHow ROUGE-1", "unit": "score", "better": "higher"},
    "wikihowR1Sd": {"name": "WikiHow ROUGE-1 SD", "unit": "score", "better": "lower"},
    "wikihowR2Sd": {"name": "WikiHow ROUGE-2 SD", "unit": "score", "better": "lower"},
    "wikihowRL": {"name": "WikiHow ROUGE-L", "unit": "score", "better": "higher"},
    "wikihowRLSd": {"name": "WikiHow ROUGE-L SD", "unit": "score", "better": "lower"},
    "redditTIFUR1": {"name": "Reddit-TIFU ROUGE-1", "unit": "score", "better": "higher"},
    "redditTIFUR1Sd": {"name": "Reddit-TIFU ROUGE-1 SD", "unit": "score", "better": "lower"},
    "redditTIFUR2Sd": {"name": "Reddit-TIFU ROUGE-2 SD", "unit": "score", "better": "lower"},
    "redditTIFURL": {"name": "Reddit-TIFU ROUGE-L", "unit": "score", "better": "higher"},
    "redditTIFURLSd": {"name": "Reddit-TIFU ROUGE-L SD", "unit": "score", "better": "lower"},
    "dialogsumR1": {"name": "DialogSum ROUGE-1", "unit": "score", "better": "higher"},
    "dialogsumR1Sd": {"name": "DialogSum ROUGE-1 SD", "unit": "score", "better": "lower"},
    "dialogsumR2Sd": {"name": "DialogSum ROUGE-2 SD", "unit": "score", "better": "lower"},
    "dialogsumRL": {"name": "DialogSum ROUGE-L", "unit": "score", "better": "higher"},
    "dialogsumRLSd": {"name": "DialogSum ROUGE-L SD", "unit": "score", "better": "lower"},
    "samsumR1": {"name": "SAMSum ROUGE-1", "unit": "score", "better": "higher"},
    "samsumR1Sd": {"name": "SAMSum ROUGE-1 SD", "unit": "score", "better": "lower"},
    "samsumR2Sd": {"name": "SAMSum ROUGE-2 SD", "unit": "score", "better": "lower"},
    "samsumRL": {"name": "SAMSum ROUGE-L", "unit": "score", "better": "higher"},
    "samsumRLSd": {"name": "SAMSum ROUGE-L SD", "unit": "score", "better": "lower"},
    "qmsumR1": {"name": "QMSum ROUGE-1", "unit": "score", "better": "higher"},
    "qmsumR1Sd": {"name": "QMSum ROUGE-1 SD", "unit": "score", "better": "lower"},
    "qmsumR2Sd": {"name": "QMSum ROUGE-2 SD", "unit": "score", "better": "lower"},
    "qmsumRL": {"name": "QMSum ROUGE-L", "unit": "score", "better": "higher"},
    "qmsumRLSd": {"name": "QMSum ROUGE-L SD", "unit": "score", "better": "lower"},
    "averageR1": {"name": "Average ROUGE-1", "unit": "score", "better": "higher"},
    "averageR1Sd": {"name": "Average ROUGE-1 SD", "unit": "score", "better": "lower"},
    "averageR2Sd": {"name": "Average ROUGE-2 SD", "unit": "score", "better": "lower"},
    "averageRL": {"name": "Average ROUGE-L", "unit": "score", "better": "higher"},
    "averageRLSd": {"name": "Average ROUGE-L SD", "unit": "score", "better": "lower"},
    "qmsumFluency": {"name": "QMSum fluency", "unit": "rating", "better": "higher", "note": "People rated 30 samples per task on a scale from 1 to 5."},
    "qmsumCoherence": {"name": "QMSum coherence", "unit": "rating", "better": "higher", "note": "People rated 30 samples per task on a scale from 1 to 5."},
    "qmsumConsistency": {"name": "QMSum consistency", "unit": "rating", "better": "higher", "note": "People rated 30 samples per task on a scale from 1 to 5."},
    "qmsumRelevance": {"name": "QMSum relevance", "unit": "rating", "better": "higher", "note": "People rated 30 samples per task on a scale from 1 to 5."},
    "wikihowFluency": {"name": "WikiHow fluency", "unit": "rating", "better": "higher", "note": "People rated 30 samples per task on a scale from 1 to 5."},
    "wikihowCoherence": {"name": "WikiHow coherence", "unit": "rating", "better": "higher", "note": "People rated 30 samples per task on a scale from 1 to 5."},
    "wikihowConsistency": {"name": "WikiHow consistency", "unit": "rating", "better": "higher", "note": "People rated 30 samples per task on a scale from 1 to 5."},
    "wikihowRelevance": {"name": "WikiHow relevance", "unit": "rating", "better": "higher", "note": "People rated 30 samples per task on a scale from 1 to 5."},
    "multinewsFluency": {"name": "MultiNews fluency", "unit": "rating", "better": "higher", "note": "People rated 30 samples per task on a scale from 1 to 5."},
    "multinewsCoherence": {"name": "MultiNews coherence", "unit": "rating", "better": "higher", "note": "People rated 30 samples per task on a scale from 1 to 5."},
    "multinewsConsistency": {"name": "MultiNews consistency", "unit": "rating", "better": "higher", "note": "People rated 30 samples per task on a scale from 1 to 5."},
    "multinewsRelevance": {"name": "MultiNews relevance", "unit": "rating", "better": "higher", "note": "People rated 30 samples per task on a scale from 1 to 5."},
  },
  async fetch() {
    const source = await fetchBytes(feed);
    if (createHash('sha256').update(new Uint8Array(source)).digest('hex') !== digest) {
      throw new Error('The source changed. Review the cited table before updating the scores.');
    }
    const rows: LeaderboardRow[] = [
      {"model": "PEGASUS LARGE (SummZoo)", "score": 8.71, "setting": "10-shot, C4+HugeNews, few-shot tuning", "trials": 5, "metrics": {"multinewsR1": 39.12, "xsumR1": 20.55, "arxivR1": 34.81, "wikihowR1": 27.74, "redditTIFUR1": 18.9, "dialogsumR1": 36.44, "samsumR1": 38.58, "qmsumR1": 31.77, "averageR1": 30.99, "multinewsRL": 19.44, "xsumRL": 14.8, "arxivRL": 29.12, "wikihowRL": 19.61, "redditTIFURL": 14.27, "dialogsumRL": 28.49, "samsumRL": 30.37, "qmsumRL": 21.48, "averageRL": 22.2, "multinewsR1Sd": 0.37, "multinewsR2Sd": 0.3, "multinewsRLSd": 0.21, "xsumR1Sd": 1.45, "xsumR2Sd": 0.93, "xsumRLSd": 1.26, "arxivR1Sd": 0.57, "arxivR2Sd": 0.09, "arxivRLSd": 0.28, "wikihowR1Sd": 0.79, "wikihowR2Sd": 0.25, "wikihowRLSd": 0.42, "redditTIFUR1Sd": 0.83, "redditTIFUR2Sd": 0.28, "redditTIFURLSd": 0.76, "dialogsumR1Sd": 1.18, "dialogsumR2Sd": 0.9, "dialogsumRLSd": 1.13, "samsumR1Sd": 1.61, "samsumR2Sd": 1.19, "samsumRLSd": 1.24, "qmsumR1Sd": 0.84, "qmsumR2Sd": 0.52, "qmsumRLSd": 0.6, "averageR1Sd": 0.96, "averageR2Sd": 0.56, "averageRLSd": 0.74, "multinewsR2": 11.15, "xsumR2": 3.98, "arxivR2": 8.46, "wikihowR2": 7.8, "redditTIFUR2": 3.89, "dialogsumR2": 10.89, "samsumR2": 13.79, "qmsumR2": 9.7}},
      {"model": "BART-FT", "score": 4.85, "setting": "10-shot, BART-large, full fine-tuning", "trials": 5, "metrics": {"multinewsR1": 38.29, "xsumR1": 24.89, "arxivR1": 28.4, "wikihowR1": 17.09, "redditTIFUR1": 13.8, "dialogsumR1": 28.62, "samsumR1": 18.07, "qmsumR1": 23.64, "averageR1": 24.1, "multinewsRL": 18.32, "xsumRL": 19.18, "arxivRL": 25.15, "wikihowRL": 12.01, "redditTIFURL": 10.48, "dialogsumRL": 22.83, "samsumRL": 14.7, "qmsumRL": 14.88, "averageRL": 17.19, "multinewsR2": 10.05, "xsumR2": 6.42, "arxivR2": 4.98, "wikihowR2": 2.37, "redditTIFUR2": 1.2, "dialogsumR2": 5.97, "samsumR2": 4.23, "qmsumR2": 3.56}},
      {"model": "BART-PT", "score": 8.15, "setting": "10-shot, BART-large, prefix-tuning", "trials": 5, "metrics": {"multinewsR1": 38.27, "xsumR1": 14.29, "arxivR1": 29.85, "wikihowR1": 25.31, "redditTIFUR1": 19.01, "dialogsumR1": 33.46, "samsumR1": 35.53, "qmsumR1": 27.58, "averageR1": 27.91, "multinewsRL": 19.28, "xsumRL": 11.52, "arxivRL": 26.76, "wikihowRL": 19.02, "redditTIFURL": 14.46, "dialogsumRL": 27.9, "samsumRL": 28.26, "qmsumRL": 19.41, "averageRL": 20.83, "multinewsR1Sd": 1.04, "multinewsR2Sd": 0.37, "multinewsRLSd": 0.23, "xsumR1Sd": 1.6, "xsumR2Sd": 0.54, "xsumRLSd": 1.05, "arxivR1Sd": 1.08, "arxivR2Sd": 0.54, "arxivRLSd": 0.87, "wikihowR1Sd": 0.66, "wikihowR2Sd": 0.35, "wikihowRLSd": 0.56, "redditTIFUR1Sd": 1.61, "redditTIFUR2Sd": 0.57, "redditTIFURLSd": 1, "dialogsumR1Sd": 0.96, "dialogsumR2Sd": 0.68, "dialogsumRLSd": 0.65, "samsumR1Sd": 1.58, "samsumR2Sd": 1.44, "samsumRLSd": 1.19, "qmsumR1Sd": 0.75, "qmsumR2Sd": 0.45, "qmsumRLSd": 0.36, "averageR1Sd": 1.16, "averageR2Sd": 0.62, "averageRLSd": 0.74, "multinewsR2": 11.38, "xsumR2": 2.77, "arxivR2": 8.08, "wikihowR2": 7.45, "redditTIFUR2": 4.07, "dialogsumR2": 10.08, "samsumR2": 12.96, "qmsumR2": 8.39}},
      {"model": "MultiBART", "score": 10.95, "setting": "10-shot, seven-task pretraining without prefixes, prefix-tuning", "trials": 5, "metrics": {"multinewsR1": 42.31, "xsumR1": 20.76, "arxivR1": 41.45, "wikihowR1": 27.64, "redditTIFUR1": 21.44, "dialogsumR1": 37.05, "samsumR1": 39.69, "qmsumR1": 33.71, "averageR1": 33.01, "multinewsRL": 21.53, "xsumRL": 17.01, "arxivRL": 37.01, "wikihowRL": 19.91, "redditTIFURL": 16.22, "dialogsumRL": 30.24, "samsumRL": 32.11, "qmsumRL": 22.27, "averageRL": 24.54, "multinewsR1Sd": 0.68, "multinewsR2Sd": 0.2, "multinewsRLSd": 0.1, "xsumR1Sd": 1.65, "xsumR2Sd": 0.72, "xsumRLSd": 1.28, "arxivR1Sd": 0.32, "arxivR2Sd": 0.36, "arxivRLSd": 0.29, "wikihowR1Sd": 0.66, "wikihowR2Sd": 0.46, "wikihowRLSd": 0.48, "redditTIFUR1Sd": 1.2, "redditTIFUR2Sd": 0.49, "redditTIFURLSd": 0.78, "dialogsumR1Sd": 1.46, "dialogsumR2Sd": 1.01, "dialogsumRLSd": 1.02, "samsumR1Sd": 1.91, "samsumR2Sd": 1.69, "samsumRLSd": 1.51, "qmsumR1Sd": 0.71, "qmsumR2Sd": 0.42, "qmsumRLSd": 0.2, "averageR1Sd": 1.07, "averageR2Sd": 0.69, "averageRLSd": 0.71, "multinewsR2": 14.55, "xsumR2": 5.76, "arxivR2": 14.68, "wikihowR2": 7.99, "redditTIFUR2": 5.17, "dialogsumR2": 12.61, "samsumR2": 16.28, "qmsumR2": 10.59}},
      {"model": "UniSumm", "score": 12.09, "setting": "10-shot, seven-task pretraining, universal prefix, decay 0.01 prefix and 0.05 LM", "trials": 5, "metrics": {"multinewsR1": 45.13, "xsumR1": 26.1, "arxivR1": 43.33, "wikihowR1": 30.87, "redditTIFUR1": 22.88, "dialogsumR1": 38.76, "samsumR1": 43.89, "qmsumR1": 36, "averageR1": 35.87, "multinewsRL": 21.63, "xsumRL": 19.92, "arxivRL": 38.69, "wikihowRL": 21.72, "redditTIFURL": 17.02, "dialogsumRL": 31.07, "samsumRL": 34.76, "qmsumRL": 23.56, "averageRL": 26.05, "multinewsR1Sd": 0.33, "multinewsR2Sd": 0.27, "multinewsRLSd": 0.23, "xsumR1Sd": 1.21, "xsumR2Sd": 0.78, "xsumRLSd": 1.15, "arxivR1Sd": 0.93, "arxivR2Sd": 0.31, "arxivRLSd": 0.83, "wikihowR1Sd": 0.4, "wikihowR2Sd": 0.31, "wikihowRLSd": 0.48, "redditTIFUR1Sd": 1.16, "redditTIFUR2Sd": 0.64, "redditTIFURLSd": 1.01, "dialogsumR1Sd": 0.99, "dialogsumR2Sd": 0.76, "dialogsumRLSd": 0.8, "samsumR1Sd": 1.07, "samsumR2Sd": 0.82, "samsumRLSd": 0.83, "qmsumR1Sd": 0.45, "qmsumR2Sd": 0.57, "qmsumRLSd": 0.3, "averageR1Sd": 0.82, "averageR2Sd": 0.56, "averageRLSd": 0.7, "multinewsR2": 15.19, "xsumR2": 7.2, "arxivR2": 15.38, "wikihowR2": 9.35, "redditTIFUR2": 5.6, "dialogsumR2": 13.38, "samsumR2": 18.53, "qmsumR2": 12.12}},
      {"model": "PEGASUS LARGE (SummZoo)", "score": 12.22, "setting": "100-shot, C4+HugeNews, few-shot tuning", "trials": 5, "metrics": {"multinewsR1": 42.36, "xsumR1": 37.3, "arxivR1": 38.08, "wikihowR1": 33.21, "redditTIFUR1": 23.4, "dialogsumR1": 41.02, "samsumR1": 44.6, "qmsumR1": 35.54, "averageR1": 36.94, "multinewsRL": 20.56, "xsumRL": 29.08, "arxivRL": 31.06, "wikihowRL": 24.41, "redditTIFURL": 17.99, "dialogsumRL": 32.29, "samsumRL": 35.16, "qmsumRL": 23.74, "averageRL": 26.79, "multinewsR1Sd": 0.2, "multinewsR2Sd": 0.24, "multinewsRLSd": 0.22, "xsumR1Sd": 0.37, "xsumR2Sd": 0.31, "xsumRLSd": 0.31, "arxivR1Sd": 0.55, "arxivR2Sd": 0.17, "arxivRLSd": 0.35, "wikihowR1Sd": 0.46, "wikihowR2Sd": 0.21, "wikihowRLSd": 0.31, "redditTIFUR1Sd": 0.71, "redditTIFUR2Sd": 0.31, "redditTIFURLSd": 0.5, "dialogsumR1Sd": 0.83, "dialogsumR2Sd": 1.01, "dialogsumRLSd": 0.85, "samsumR1Sd": 0.47, "samsumR2Sd": 0.39, "samsumRLSd": 0.6, "qmsumR1Sd": 0.72, "qmsumR2Sd": 0.82, "qmsumRLSd": 0.72, "averageR1Sd": 0.54, "averageR2Sd": 0.43, "averageRLSd": 0.48, "qmsumFluency": 4.46, "qmsumCoherence": 4.1, "qmsumConsistency": 3.33, "qmsumRelevance": 3.27, "wikihowFluency": 4.43, "wikihowCoherence": 4.17, "wikihowConsistency": 4.17, "wikihowRelevance": 4.33, "multinewsFluency": 4.23, "multinewsCoherence": 3.95, "multinewsConsistency": 3.53, "multinewsRelevance": 3.72, "multinewsR2": 12.78, "xsumR2": 13.69, "arxivR2": 10.14, "wikihowR2": 10.86, "redditTIFUR2": 5.71, "dialogsumR2": 14.53, "samsumR2": 18.4, "qmsumR2": 11.68}},
      {"model": "BART-FT", "score": 9.67, "setting": "100-shot, BART-large, full fine-tuning", "trials": 5, "metrics": {"multinewsR1": 42.65, "xsumR1": 27.45, "arxivR1": 36.69, "wikihowR1": 26.46, "redditTIFUR1": 17.91, "dialogsumR1": 38.77, "samsumR1": 37.36, "qmsumR1": 33.96, "averageR1": 32.66, "multinewsRL": 20.69, "xsumRL": 21.74, "arxivRL": 32.67, "wikihowRL": 18.83, "redditTIFURL": 13.33, "dialogsumRL": 31.4, "samsumRL": 30.02, "qmsumRL": 22.1, "averageRL": 23.85, "multinewsR2": 13.27, "xsumR2": 7.21, "arxivR2": 10.07, "wikihowR2": 6.91, "redditTIFUR2": 2.58, "dialogsumR2": 12.91, "samsumR2": 14.14, "qmsumR2": 10.3}},
      {"model": "BART-PT", "score": 11.82, "setting": "100-shot, BART-large, prefix-tuning", "trials": 5, "metrics": {"multinewsR1": 43.86, "xsumR1": 29.7, "arxivR1": 38.03, "wikihowR1": 32.35, "redditTIFUR1": 23.1, "dialogsumR1": 41.2, "samsumR1": 43.39, "qmsumR1": 35.07, "averageR1": 35.84, "multinewsRL": 20.79, "xsumRL": 23.7, "arxivRL": 34.2, "wikihowRL": 23.23, "redditTIFURL": 17.42, "dialogsumRL": 32.76, "samsumRL": 34.42, "qmsumRL": 23.1, "averageRL": 26.2, "multinewsR1Sd": 0.11, "multinewsR2Sd": 0.23, "multinewsRLSd": 0.21, "xsumR1Sd": 0.27, "xsumR2Sd": 0.28, "xsumRLSd": 0.3, "arxivR1Sd": 0.83, "arxivR2Sd": 0.38, "arxivRLSd": 0.76, "wikihowR1Sd": 0.25, "wikihowR2Sd": 0.15, "wikihowRLSd": 0.22, "redditTIFUR1Sd": 0.72, "redditTIFUR2Sd": 0.39, "redditTIFURLSd": 0.57, "dialogsumR1Sd": 0.9, "dialogsumR2Sd": 1.08, "dialogsumRLSd": 0.83, "samsumR1Sd": 0.29, "samsumR2Sd": 0.54, "samsumRLSd": 0.57, "qmsumR1Sd": 0.55, "qmsumR2Sd": 0.55, "qmsumRLSd": 0.41, "averageR1Sd": 0.49, "averageR2Sd": 0.45, "averageRLSd": 0.48, "qmsumFluency": 4.4, "qmsumCoherence": 3.87, "qmsumConsistency": 3.13, "qmsumRelevance": 2.8, "wikihowFluency": 4.3, "wikihowCoherence": 4, "wikihowConsistency": 3.93, "wikihowRelevance": 4.17, "multinewsFluency": 4.17, "multinewsCoherence": 3.8, "multinewsConsistency": 3.27, "multinewsRelevance": 3.63, "multinewsR2": 13.97, "xsumR2": 9.87, "arxivR2": 11.46, "wikihowR2": 10.42, "redditTIFUR2": 5.41, "dialogsumR2": 13.97, "samsumR2": 17.82, "qmsumR2": 11.66}},
      {"model": "MultiBART", "score": 13.58, "setting": "100-shot, seven-task pretraining without prefixes, prefix-tuning", "trials": 5, "metrics": {"multinewsR1": 45.71, "xsumR1": 31.48, "arxivR1": 43.56, "wikihowR1": 34.1, "redditTIFUR1": 24.06, "dialogsumR1": 42.16, "samsumR1": 45.47, "qmsumR1": 37.67, "averageR1": 38.03, "multinewsRL": 22.21, "xsumRL": 25, "arxivRL": 39.01, "wikihowRL": 25.03, "redditTIFURL": 17.97, "dialogsumRL": 33.79, "samsumRL": 36.6, "qmsumRL": 24.68, "averageRL": 28.04, "multinewsR1Sd": 0.26, "multinewsR2Sd": 0.21, "multinewsRLSd": 0.19, "xsumR1Sd": 0.11, "xsumR2Sd": 0.08, "xsumRLSd": 0.05, "arxivR1Sd": 0.64, "arxivR2Sd": 0.19, "arxivRLSd": 0.6, "wikihowR1Sd": 0.38, "wikihowR2Sd": 0.26, "wikihowRLSd": 0.31, "redditTIFUR1Sd": 0.68, "redditTIFUR2Sd": 0.43, "redditTIFURLSd": 0.61, "dialogsumR1Sd": 1.01, "dialogsumR2Sd": 1.16, "dialogsumRLSd": 0.95, "samsumR1Sd": 0.4, "samsumR2Sd": 0.47, "samsumRLSd": 0.5, "qmsumR1Sd": 0.34, "qmsumR2Sd": 0.32, "qmsumRLSd": 0.24, "averageR1Sd": 0.48, "averageR2Sd": 0.39, "averageRLSd": 0.43, "multinewsR2": 15.78, "xsumR2": 10.88, "arxivR2": 15.97, "wikihowR2": 11.31, "redditTIFUR2": 5.89, "dialogsumR2": 15.71, "samsumR2": 19.68, "qmsumR2": 13.38}},
      {"model": "UniSumm", "score": 13.97, "setting": "100-shot, seven-task pretraining, universal prefix, decay 0.01 prefix and 0.05 LM", "trials": 5, "metrics": {"multinewsR1": 45.91, "xsumR1": 33.33, "arxivR1": 44.33, "wikihowR1": 34.9, "redditTIFUR1": 24.54, "dialogsumR1": 42.43, "samsumR1": 46.93, "qmsumR1": 38.38, "averageR1": 38.84, "multinewsRL": 22.24, "xsumRL": 25.85, "arxivRL": 39.71, "wikihowRL": 25.7, "redditTIFURL": 18.3, "dialogsumRL": 33.74, "samsumRL": 37.28, "qmsumRL": 25.36, "averageRL": 28.52, "multinewsR1Sd": 0.19, "multinewsR2Sd": 0.3, "multinewsRLSd": 0.29, "xsumR1Sd": 0.27, "xsumR2Sd": 0.18, "xsumRLSd": 0.23, "arxivR1Sd": 0.54, "arxivR2Sd": 0.18, "arxivRLSd": 0.54, "wikihowR1Sd": 0.21, "wikihowR2Sd": 0.1, "wikihowRLSd": 0.15, "redditTIFUR1Sd": 0.52, "redditTIFUR2Sd": 0.26, "redditTIFURLSd": 0.49, "dialogsumR1Sd": 0.91, "dialogsumR2Sd": 1.1, "dialogsumRLSd": 1, "samsumR1Sd": 0.47, "samsumR2Sd": 0.3, "samsumRLSd": 0.41, "qmsumR1Sd": 0.3, "qmsumR2Sd": 0.23, "qmsumRLSd": 0.17, "averageR1Sd": 0.43, "averageR2Sd": 0.33, "averageRLSd": 0.41, "qmsumFluency": 4.9, "qmsumCoherence": 4.5, "qmsumConsistency": 3.8, "qmsumRelevance": 3.97, "wikihowFluency": 4.68, "wikihowCoherence": 4.43, "wikihowConsistency": 4.67, "wikihowRelevance": 4.67, "multinewsFluency": 4.63, "multinewsCoherence": 4.17, "multinewsConsistency": 4.07, "multinewsRelevance": 4.3, "multinewsR2": 15.86, "xsumR2": 11.36, "arxivR2": 16.42, "wikihowR2": 11.73, "redditTIFUR2": 6.17, "dialogsumR2": 15.64, "samsumR2": 20.65, "qmsumR2": 13.89}},
      {"model": "text-davinci-002", "score": 10.96, "setting": "1-shot in-context learning", "metrics": {"qmsumFluency": 4.93, "qmsumCoherence": 4.8, "qmsumConsistency": 4.03, "qmsumRelevance": 4.17, "wikihowFluency": 4.9, "wikihowCoherence": 4.83, "wikihowConsistency": 4.63, "wikihowRelevance": 4.58, "multinewsFluency": 4.97, "multinewsCoherence": 4.73, "multinewsConsistency": 3.07, "multinewsRelevance": 2.73, "multinewsR2": 11.01, "xsumR2": 8.87, "arxivR2": 10.83, "wikihowR2": 8.56, "redditTIFUR2": 6.03, "dialogsumR2": 13.08, "samsumR2": 17.65, "qmsumR2": 11.62}},
      {"model": "UniSumm", "score": 11.4, "setting": "10-shot, three-task pretraining on CNNDM, PubMed and MediaSum", "trials": 5, "metrics": {"multinewsR2": 15.3, "xsumR2": 4.8, "arxivR2": 15, "wikihowR2": 9.2, "redditTIFUR2": 5.7, "dialogsumR2": 12.6, "samsumR2": 17.1, "qmsumR2": 11.5}},
      {"model": "UniSumm", "score": 11.9, "setting": "10-shot, random prefix initialization", "trials": 5, "metrics": {"multinewsR2": 15.6, "xsumR2": 4.4, "arxivR2": 16.2, "wikihowR2": 9.4, "redditTIFUR2": 6, "dialogsumR2": 13.3, "samsumR2": 18.1, "qmsumR2": 11.9}},
      {"model": "UniSumm", "score": 11.9, "setting": "10-shot, CNNDM prefix initialization", "trials": 5, "metrics": {"multinewsR2": 15.1, "xsumR2": 6.3, "arxivR2": 14.8, "wikihowR2": 9.4, "redditTIFUR2": 5.6, "dialogsumR2": 13.1, "samsumR2": 18.7, "qmsumR2": 11.9}},
      {"model": "UniSumm", "score": 12.07, "setting": "10-shot, prefix and LM decay both 0.01", "trials": 5, "metrics": {"multinewsR2": 15.32, "xsumR2": 6.52, "arxivR2": 15.5, "wikihowR2": 9.48, "redditTIFUR2": 5.72, "dialogsumR2": 13.39, "samsumR2": 18.55, "qmsumR2": 12.06}},
      {"model": "UniSumm", "score": 11.9, "setting": "10-shot, prefix and LM decay both 0.05", "trials": 5, "metrics": {"multinewsR2": 15, "xsumR2": 6.41, "arxivR2": 15.2, "wikihowR2": 9.37, "redditTIFUR2": 5.55, "dialogsumR2": 13.26, "samsumR2": 18.38, "qmsumR2": 12.04}},
      {"model": "UniSumm", "score": 13.6, "setting": "100-shot, three-task pretraining on CNNDM, PubMed and MediaSum", "trials": 5, "metrics": {"multinewsR2": 15.8, "xsumR2": 10.9, "arxivR2": 15.7, "wikihowR2": 11.9, "redditTIFUR2": 6.1, "dialogsumR2": 15.6, "samsumR2": 19.8, "qmsumR2": 13.5}},
      {"model": "UniSumm", "score": 13.9, "setting": "100-shot, random prefix initialization", "trials": 5, "metrics": {"multinewsR2": 16, "xsumR2": 11.1, "arxivR2": 16.3, "wikihowR2": 11.6, "redditTIFUR2": 6.1, "dialogsumR2": 15.7, "samsumR2": 21, "qmsumR2": 13.7}},
      {"model": "UniSumm", "score": 13.8, "setting": "100-shot, CNNDM prefix initialization", "trials": 5, "metrics": {"multinewsR2": 15.8, "xsumR2": 11.1, "arxivR2": 15.8, "wikihowR2": 11.7, "redditTIFUR2": 6.1, "dialogsumR2": 15.5, "samsumR2": 20.7, "qmsumR2": 13.7}},
      {"model": "UniSumm", "score": 13.95, "setting": "100-shot, prefix and LM decay both 0.01", "trials": 5, "metrics": {"multinewsR2": 15.47, "xsumR2": 11.57, "arxivR2": 16.5, "wikihowR2": 11.81, "redditTIFUR2": 6.17, "dialogsumR2": 15.71, "samsumR2": 20.93, "qmsumR2": 13.4}},
      {"model": "UniSumm", "score": 13.96, "setting": "100-shot, prefix and LM decay both 0.05", "trials": 5, "metrics": {"multinewsR2": 15.82, "xsumR2": 11.3, "arxivR2": 16.15, "wikihowR2": 11.72, "redditTIFUR2": 6.23, "dialogsumR2": 15.74, "samsumR2": 20.96, "qmsumR2": 13.73}},
    ];
    return checked(rows, 21);
  },
};
export default board;
