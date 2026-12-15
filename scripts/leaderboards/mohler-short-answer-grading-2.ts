// UNT Computer Science Short Answer Dataset 2.0. Tables 5 to 7 and sections 3.5 and 5.
// The score is root mean square error across all graded answers. The median error is computed per question. Lower error is better.
// The source digest guards the reviewed values. Recheck the table if it changes.
import { createHash } from 'node:crypto';
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchBytes } from '../lib/util.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';

const feed = 'https://aclanthology.org/P11-1076.pdf';
const digest = 'a20f05137745fb2c4cdb39bd71bc4dbb5ac1ae76a9876c42932fffe17b0e3b50';
const board: Leaderboard = {
  benchmark: 'mohler-short-answer-grading-2',
  static: 'paper',
  url: 'https://aclanthology.org/P11-1076/',
  feed,
  terms: "The ACL Anthology hosts the paper. See https://aclanthology.org/faq/copyright/ for rights and attribution.",
  headline: "The score is root mean square error across all graded answers. The median error is computed per question. Lower error is better.",
  stats: {
    "pearson": {"name": "Pearson correlation", "unit": "score", "better": "higher"},
    "median": {"name": "Median question RMSE", "unit": "score", "better": "lower"},
  },
  async fetch() {
    const source = await fetchBytes(feed);
    if (createHash('sha256').update(new Uint8Array(source)).digest('hex') !== digest) {
      throw new Error('The source changed. Review the cited table before updating the scores.');
    }
    const rows: LeaderboardRow[] = [
      {"model": "Lesk + isotonic regression", "score": 1.034, "setting": "Standard", "metrics": {"pearson": 0.45, "median": 0.93}},
      {"model": "Lesk + isotonic regression", "score": 1.05, "setting": "Question demoting", "metrics": {"pearson": 0.462, "median": 0.919}},
      {"model": "JCN + isotonic regression", "score": 1.022, "setting": "Standard", "metrics": {"pearson": 0.443, "median": 0.954}},
      {"model": "JCN + isotonic regression", "score": 1.026, "setting": "Question demoting", "metrics": {"pearson": 0.461, "median": 0.923}},
      {"model": "HSO + isotonic regression", "score": 1.036, "setting": "Standard", "metrics": {"pearson": 0.441, "median": 0.966}},
      {"model": "HSO + isotonic regression", "score": 1.034, "setting": "Question demoting", "metrics": {"pearson": 0.456, "median": 0.935}},
      {"model": "PATH + isotonic regression", "score": 1.029, "setting": "Standard", "metrics": {"pearson": 0.436, "median": 0.94}},
      {"model": "PATH + isotonic regression", "score": 1.03, "setting": "Question demoting", "metrics": {"pearson": 0.457, "median": 0.918}},
      {"model": "RES + isotonic regression", "score": 1.045, "setting": "Standard", "metrics": {"pearson": 0.409, "median": 0.996}},
      {"model": "RES + isotonic regression", "score": 1.035, "setting": "Question demoting", "metrics": {"pearson": 0.431, "median": 0.941}},
      {"model": "Lin + isotonic regression", "score": 1.069, "setting": "Standard", "metrics": {"pearson": 0.382, "median": 0.981}},
      {"model": "Lin + isotonic regression", "score": 1.056, "setting": "Question demoting", "metrics": {"pearson": 0.407, "median": 0.949}},
      {"model": "LCH + isotonic regression", "score": 1.068, "setting": "Standard", "metrics": {"pearson": 0.367, "median": 0.986}},
      {"model": "LCH + isotonic regression", "score": 1.069, "setting": "Question demoting", "metrics": {"pearson": 0.387, "median": 0.958}},
      {"model": "WUP + isotonic regression", "score": 1.09, "setting": "Standard", "metrics": {"pearson": 0.325, "median": 1.027}},
      {"model": "WUP + isotonic regression", "score": 1.086, "setting": "Question demoting", "metrics": {"pearson": 0.343, "median": 0.977}},
      {"model": "ESA + isotonic regression", "score": 1.031, "setting": "Standard", "metrics": {"pearson": 0.395, "median": 0.99}},
      {"model": "ESA + isotonic regression", "score": 1.086, "setting": "Question demoting", "metrics": {"pearson": 0.401, "median": 0.955}},
      {"model": "LSA + isotonic regression", "score": 1.065, "setting": "Standard", "metrics": {"pearson": 0.328, "median": 0.951}},
      {"model": "LSA + isotonic regression", "score": 1.061, "setting": "Question demoting", "metrics": {"pearson": 0.335, "median": 1}},
      {"model": "tf*idf + isotonic regression", "score": 1.085, "setting": "Standard", "metrics": {"pearson": 0.281, "median": 0.991}},
      {"model": "tf*idf + isotonic regression", "score": 1.022, "setting": "Question demoting", "metrics": {"pearson": 0.327, "median": 0.918}},
      {"model": "Graph alignment + isotonic regression", "score": 1.018, "setting": "Standard", "metrics": {"pearson": 0.411, "median": 0.91}},
      {"model": "Graph alignment + isotonic regression", "score": 1.078, "setting": "IDF", "metrics": {"pearson": 0.277, "median": 0.97}},
      {"model": "Graph alignment + isotonic regression", "score": 1.046, "setting": "Question demoting", "metrics": {"pearson": 0.428, "median": 0.919}},
      {"model": "Graph alignment + isotonic regression", "score": 1.076, "setting": "Question demoting and IDF", "metrics": {"pearson": 0.291, "median": 0.992}},
      {"model": "SVMRank", "score": 1.042, "setting": "Bag of words, linear kernel, 12-fold cross-validation", "metrics": {"pearson": 0.48, "median": 0.943}},
      {"model": "SVMRank", "score": 1.093, "setting": "Unnormalized alignment, linear kernel, 12-fold cross-validation", "metrics": {"pearson": 0.266, "median": 0.974}},
      {"model": "SVMRank", "score": 1.038, "setting": "Unnormalized hybrid, linear kernel, 12-fold cross-validation", "metrics": {"pearson": 0.451, "median": 0.903}},
      {"model": "SVMRank", "score": 1.015, "setting": "Normalized alignment, linear kernel, 12-fold cross-validation", "metrics": {"pearson": 0.447, "median": 0.865}},
      {"model": "SVMRank", "score": 0.998, "setting": "Normalized hybrid, linear kernel, 12-fold cross-validation", "metrics": {"pearson": 0.518, "median": 0.873}},
      {"model": "SVMRank", "score": 1.029, "setting": "All alignment features, linear kernel, 12-fold cross-validation", "metrics": {"pearson": 0.424, "median": 0.904}},
      {"model": "SVMRank", "score": 1.021, "setting": "All hybrid features, linear kernel, 12-fold cross-validation", "metrics": {"pearson": 0.493, "median": 0.901}},
      {"model": "SVR", "score": 0.999, "setting": "Bag of words, linear kernel, 12-fold cross-validation", "metrics": {"pearson": 0.431, "median": 0.91}},
      {"model": "SVR", "score": 1.133, "setting": "Unnormalized alignment, linear kernel, 12-fold cross-validation", "metrics": {"pearson": 0.167, "median": 0.987}},
      {"model": "SVR", "score": 0.995, "setting": "Unnormalized hybrid, linear kernel, 12-fold cross-validation", "metrics": {"pearson": 0.437, "median": 0.893}},
      {"model": "SVR", "score": 1.001, "setting": "Normalized alignment, linear kernel, 12-fold cross-validation", "metrics": {"pearson": 0.433, "median": 0.894}},
      {"model": "SVR", "score": 0.982, "setting": "Normalized hybrid, linear kernel, 12-fold cross-validation", "metrics": {"pearson": 0.459, "median": 0.877}},
      {"model": "SVR", "score": 1.003, "setting": "All alignment features, linear kernel, 12-fold cross-validation", "metrics": {"pearson": 0.434, "median": 0.886}},
      {"model": "SVR", "score": 0.978, "setting": "All hybrid features, linear kernel, 12-fold cross-validation", "metrics": {"pearson": 0.464, "median": 0.862}},
    ];
    return checked(rows, 40);
  },
};
export default board;
