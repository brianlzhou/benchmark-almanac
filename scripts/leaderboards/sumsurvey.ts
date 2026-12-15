// SumSurvey. Tables 2 to 6 and Appendix C.
// Scores show ROUGE-1 F1 on SumSurvey on the paper’s 0 to 100 scale. Supervised models train for ten epochs and decode with beam size five. Oracle training selects sentences by ROUGE-2 recall. Zero-shot models receive a 256-word summary limit.
// The source digest guards the reviewed values. Recheck the table if it changes.
import { createHash } from 'node:crypto';
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchBytes } from '../lib/util.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';

const feed = 'https://aclanthology.org/2024.findings-acl.574.pdf';
const digest = 'c4687dbab06d5c3c0c575e19bdde819591d7fa00fe260760f5c06ad4d333af30';
const board: Leaderboard = {
  benchmark: 'sumsurvey',
  static: 'paper',
  url: 'https://aclanthology.org/2024.findings-acl.574/',
  feed,
  terms: "The ACL Anthology hosts the paper. See https://aclanthology.org/faq/copyright/ for rights and attribution.",
  headline: "Scores show ROUGE-1 F1 on SumSurvey on the paper’s 0 to 100 scale. Supervised models train for ten epochs and decode with beam size five. Oracle training selects sentences by ROUGE-2 recall. Zero-shot models receive a 256-word summary limit.",
  stats: {
    "r2": {"name": "ROUGE-2 F1", "unit": "score", "better": "higher"},
    "rl": {"name": "ROUGE-L F1", "unit": "score", "better": "higher"},
    "bp": {"name": "BERTScore precision", "unit": "score", "better": "higher"},
    "br": {"name": "BERTScore recall", "unit": "score", "better": "higher"},
    "bf": {"name": "BERTScore F1", "unit": "score", "better": "higher"},
    "uniRel": {"name": "UniEval relevance", "unit": "score", "better": "higher"},
    "uniFlu": {"name": "UniEval fluency", "unit": "score", "better": "higher"},
    "chatSimilarity": {"name": "ChatGPT reference similarity", "unit": "rating", "better": "higher", "note": "ChatGPT rated the summaries on a scale from 1 to 5."},
    "chatGrammar": {"name": "ChatGPT grammatical accuracy", "unit": "rating", "better": "higher", "note": "ChatGPT rated the summaries on a scale from 1 to 5."},
    "chatCoherence": {"name": "ChatGPT coherence", "unit": "rating", "better": "higher", "note": "ChatGPT rated the summaries on a scale from 1 to 5."},
    "chatClarity": {"name": "ChatGPT referential clarity", "unit": "rating", "better": "higher", "note": "ChatGPT rated the summaries on a scale from 1 to 5."},
    "vicSimilarity": {"name": "Vicuna reference similarity", "unit": "rating", "better": "higher", "note": "Vicuna rated the summaries on a scale from 1 to 5."},
    "vicGrammar": {"name": "Vicuna grammatical accuracy", "unit": "rating", "better": "higher", "note": "Vicuna rated the summaries on a scale from 1 to 5."},
    "vicCoherence": {"name": "Vicuna coherence", "unit": "rating", "better": "higher", "note": "Vicuna rated the summaries on a scale from 1 to 5."},
    "vicClarity": {"name": "Vicuna referential clarity", "unit": "rating", "better": "higher", "note": "Vicuna rated the summaries on a scale from 1 to 5."},
    "humanFlu": {"name": "Human fluency", "unit": "rating", "better": "higher", "note": "People rated 50 samples on a scale from 1 to 5."},
    "humanCo": {"name": "Human coherence", "unit": "rating", "better": "higher", "note": "People rated 50 samples on a scale from 1 to 5."},
    "humanNon": {"name": "Human non-redundancy", "unit": "rating", "better": "higher", "note": "People rated 50 samples on a scale from 1 to 5."},
    "humanInfo": {"name": "Human informativeness", "unit": "rating", "better": "higher", "note": "People rated 50 samples on a scale from 1 to 5."},
    "novel1": {"name": "Novel unigrams", "unit": "%"},
    "novel2": {"name": "Novel bigrams", "unit": "%"},
    "novel3": {"name": "Novel trigrams", "unit": "%"},
    "novel4": {"name": "Novel four-grams", "unit": "%"},
  },
  async fetch() {
    const source = await fetchBytes(feed);
    if (createHash('sha256').update(new Uint8Array(source)).digest('hex') !== digest) {
      throw new Error('The source changed. Review the cited table before updating the scores.');
    }
    const rows: LeaderboardRow[] = [
      {"model": "led-large-16384 (SumSurvey)", "score": 43.47, "setting": "16k input, natural order in training", "metrics": {"r2": 14.66, "rl": 23.03, "bp": 85.85, "br": 86.68, "bf": 86.25, "uniRel": 83.38, "chatSimilarity": 3.3, "vicSimilarity": 3.02, "novel1": 7.71, "novel2": 24.83, "novel3": 44.46, "novel4": 57.54, "uniFlu": 85.69, "chatGrammar": 3.74, "chatCoherence": 3.66, "chatClarity": 3.48, "vicGrammar": 3.72, "vicCoherence": 3.74, "vicClarity": 3.74, "humanFlu": 3.52, "humanCo": 2.9, "humanNon": 3.76, "humanInfo": 3.04}},
      {"model": "pegasus-x-large (SumSurvey)", "score": 39.2, "setting": "10k input, natural order in training", "metrics": {"r2": 13.01, "rl": 22.28, "bp": 85.66, "br": 84.73, "bf": 85.17, "uniRel": 71.18, "novel1": 3.55, "novel2": 10.58, "novel3": 19.88, "novel4": 27.58}},
      {"model": "long-t5-tglobal-base (SumSurvey)", "score": 42.89, "setting": "16k input, fine-tuned", "metrics": {"r2": 15.05, "rl": 23.87, "bp": 86.42, "br": 86.11, "bf": 86.24, "uniRel": 82.32, "chatSimilarity": 3.12, "vicSimilarity": 2.69, "novel1": 4.67, "novel2": 15.38, "novel3": 29.59, "novel4": 40.54, "uniFlu": 85.93, "chatGrammar": 3.64, "chatCoherence": 3.58, "chatClarity": 3.32, "vicGrammar": 3.46, "vicCoherence": 3.46, "vicClarity": 3.46, "humanFlu": 3.68, "humanCo": 2.64, "humanNon": 2.52, "humanInfo": 2.78}},
      {"model": "gpt-3.5-turbo-16k", "score": 39.16, "setting": "Zero-shot, up to 256 words", "metrics": {"r2": 10.94, "rl": 20.8, "bp": 86.31, "br": 84.69, "bf": 85.46, "uniRel": 92.63, "chatSimilarity": 3.84, "vicSimilarity": 3.14, "novel1": 7.55, "novel2": 37.69, "novel3": 67.01, "novel4": 82.07, "uniFlu": 92.84, "chatGrammar": 4.48, "chatCoherence": 4.42, "chatClarity": 4.1, "vicGrammar": 4.14, "vicCoherence": 4.14, "vicClarity": 4.14, "humanFlu": 4.34, "humanCo": 4.28, "humanNon": 3.42, "humanInfo": 3.16}},
      {"model": "chatglm3-6b-32k", "score": 36.99, "setting": "Zero-shot, up to 256 words", "metrics": {"r2": 10.24, "rl": 10.09, "bp": 84.78, "br": 83.97, "bf": 84.34, "uniRel": 95.1, "chatSimilarity": 4.02, "vicSimilarity": 3.64, "novel1": 10.88, "novel2": 44.71, "novel3": 73.7, "novel4": 86.46, "uniFlu": 92.23, "chatGrammar": 4.2, "chatCoherence": 4.22, "chatClarity": 4.08, "vicGrammar": 4.08, "vicCoherence": 4.1, "vicClarity": 4.1, "humanFlu": 4.3, "humanCo": 2.98, "humanNon": 4.1, "humanInfo": 3.02}},
      {"model": "vicuna-13b-v1.5-16k", "score": 33.37, "setting": "Zero-shot, up to 256 words", "metrics": {"r2": 8.35, "rl": 18.83, "bp": 86.01, "br": 83.05, "bf": 84.47, "uniRel": 90.84, "chatSimilarity": 2.92, "vicSimilarity": 2.74, "novel1": 8.81, "novel2": 39.36, "novel3": 66.49, "novel4": 79.63, "uniFlu": 92.87, "chatGrammar": 3.5, "chatCoherence": 3.4, "chatClarity": 3.24, "vicGrammar": 3.62, "vicCoherence": 3.62, "vicClarity": 3.62, "humanFlu": 4.18, "humanCo": 4.04, "humanNon": 3.36, "humanInfo": 2.66}},
      {"model": "BART (SumSurvey)", "score": 36.06, "setting": "1k input, natural order in training", "metrics": {"r2": 10.58, "rl": 20.65}},
      {"model": "led-large-16384 (SumSurvey)", "score": 40.19, "setting": "4k input, natural order in training", "metrics": {"r2": 12.43, "rl": 21.57}},
      {"model": "led-large-16384 (SumSurvey)", "score": 40.89, "setting": "8k input, natural order in training", "metrics": {"r2": 12.78, "rl": 21.7}},
      {"model": "PEGASUS (SumSurvey)", "score": 33.68, "setting": "1k input, natural order in training", "metrics": {"r2": 9.47, "rl": 19.3}},
      {"model": "pegasus-x-large (SumSurvey)", "score": 37.05, "setting": "4k input, natural order in training", "metrics": {"r2": 11.59, "rl": 21.38}},
      {"model": "pegasus-x-large (SumSurvey)", "score": 38.79, "setting": "8k input, natural order in training", "metrics": {"r2": 12.84, "rl": 22.27}},
      {"model": "BART (SumSurvey)", "score": 36.59, "setting": "1k input, oracle selection in training", "metrics": {"r2": 10.27, "rl": 19.5}},
      {"model": "led-large-16384 (SumSurvey)", "score": 39.83, "setting": "4k input, oracle selection in training", "metrics": {"r2": 11.47, "rl": 20.69}},
      {"model": "led-large-16384 (SumSurvey)", "score": 38.33, "setting": "8k input, oracle selection in training", "metrics": {"r2": 11.19, "rl": 20.33}},
      {"model": "led-large-16384 (SumSurvey)", "score": 42.49, "setting": "16k input, oracle selection in training", "metrics": {"r2": 13.75, "rl": 22.42}},
      {"model": "PEGASUS (SumSurvey)", "score": 33.66, "setting": "1k input, oracle selection in training", "metrics": {"r2": 9.52, "rl": 19.28}},
      {"model": "pegasus-x-large (SumSurvey)", "score": 36.31, "setting": "4k input, oracle selection in training", "metrics": {"r2": 10.8, "rl": 20.11}},
      {"model": "pegasus-x-large (SumSurvey)", "score": 38.27, "setting": "8k input, oracle selection in training", "metrics": {"r2": 12.22, "rl": 21.39}},
      {"model": "pegasus-x-large (SumSurvey)", "score": 38.31, "setting": "10k input, oracle selection in training", "metrics": {"r2": 12.4, "rl": 21.52}},
    ];
    return checked(rows, 20);
  },
};
export default board;
