// Sequential Question Answering. Table 2, the DynSP release logs, TAPAS Table 5, intermediate pre-training Tables 3 and 8, MATE Tables 4 and 8, TableFormer Tables 1 and 6.
// The score is the percentage of correctly answered questions on the original SQA test. Sequence accuracy requires all questions in a sequence to be correct. Positions start at one. The published DynSP logs cover 3,012 questions in 1,025 sequences.
// The source digest guards the reviewed values. Recheck the table if it changes.
import { createHash } from 'node:crypto';
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchBytes } from '../lib/util.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';

const feed = 'https://aclanthology.org/P17-1167.pdf';
const digest = '928d9d99b9427c67b1064703db89640fc8c8d1995e00b87124fb9b9b31c0c56c';
const board: Leaderboard = {
  benchmark: 'sequential-question-answering',
  static: 'paper',
  url: 'https://aclanthology.org/P17-1167/',
  feed,
  terms: "The ACL Anthology hosts the paper. See https://aclanthology.org/faq/copyright/ for rights and attribution.",
  headline: "The score is the percentage of correctly answered questions on the original SQA test. Sequence accuracy requires all questions in a sequence to be correct. Positions start at one. The published DynSP logs cover 3,012 questions in 1,025 sequences.",
  parts: {
    "position1": {"name": "Question 1", "unit": "%", "better": "higher", "group": "Question position"},
    "position2": {"name": "Question 2", "unit": "%", "better": "higher", "group": "Question position"},
    "position3": {"name": "Question 3", "unit": "%", "better": "higher", "group": "Question position"},
    "position4": {"name": "Question 4", "unit": "%", "better": "higher", "group": "Question position"},
    "position5": {"name": "Question 5", "unit": "%", "better": "higher", "group": "Question position"},
    "position6": {"name": "Question 6", "unit": "%", "better": "higher", "group": "Question position"},
    "position7": {"name": "Question 7", "unit": "%", "better": "higher", "group": "Question position"},
  },
  stats: {
    "sequences": {"name": "Sequence accuracy", "unit": "%", "better": "higher"},
    "perturbed": {"name": "Accuracy after row and column shuffling", "unit": "%", "better": "higher"},
    "denotation": {"name": "Denotation accuracy", "unit": "%", "better": "higher"},
    "variation": {"name": "Prediction variation lower bound", "unit": "%", "better": "lower"},
    "allIqr": {"name": "Question accuracy, half IQR", "unit": "%"},
    "allDev": {"name": "Development, question accuracy", "unit": "%", "better": "higher"},
    "allDevIqr": {"name": "Development, question accuracy, half IQR", "unit": "%"},
    "sequencesIqr": {"name": "Sequence accuracy, half IQR", "unit": "%"},
    "sequencesDev": {"name": "Development, sequence accuracy", "unit": "%", "better": "higher"},
    "sequencesDevIqr": {"name": "Development, sequence accuracy, half IQR", "unit": "%"},
    "position1Iqr": {"name": "Question 1, half IQR", "unit": "%"},
    "position1Dev": {"name": "Development, question 1", "unit": "%", "better": "higher"},
    "position1DevIqr": {"name": "Development, question 1, half IQR", "unit": "%"},
    "position2Iqr": {"name": "Question 2, half IQR", "unit": "%"},
    "position2Dev": {"name": "Development, question 2", "unit": "%", "better": "higher"},
    "position2DevIqr": {"name": "Development, question 2, half IQR", "unit": "%"},
    "position3Iqr": {"name": "Question 3, half IQR", "unit": "%"},
    "position3Dev": {"name": "Development, question 3", "unit": "%", "better": "higher"},
    "position3DevIqr": {"name": "Development, question 3, half IQR", "unit": "%"},
    "sequencesCorrect": {"name": "Sequences, correct", "unit": "count", "better": "higher"},
    "sequencesTotal": {"name": "Sequences, total", "unit": "count"},
    "answersCorrect": {"name": "Answers, correct", "unit": "count", "better": "higher"},
    "answersTotal": {"name": "Answers, total", "unit": "count"},
    "position1Correct": {"name": "Question 1, correct", "unit": "count", "better": "higher"},
    "position1Total": {"name": "Question 1, total", "unit": "count"},
    "position2Correct": {"name": "Question 2, correct", "unit": "count", "better": "higher"},
    "position2Total": {"name": "Question 2, total", "unit": "count"},
    "position3Correct": {"name": "Question 3, correct", "unit": "count", "better": "higher"},
    "position3Total": {"name": "Question 3, total", "unit": "count"},
    "position4Correct": {"name": "Question 4, correct", "unit": "count", "better": "higher"},
    "position4Total": {"name": "Question 4, total", "unit": "count"},
    "position5Correct": {"name": "Question 5, correct", "unit": "count", "better": "higher"},
    "position5Total": {"name": "Question 5, total", "unit": "count"},
    "position6Correct": {"name": "Question 6, correct", "unit": "count", "better": "higher"},
    "position6Total": {"name": "Question 6, total", "unit": "count"},
    "position7Correct": {"name": "Question 7, correct", "unit": "count", "better": "higher"},
    "position7Total": {"name": "Question 7, total", "unit": "count"},
  },
  async fetch() {
    const source = await fetchBytes(feed);
    if (createHash('sha256').update(new Uint8Array(source)).digest('hex') !== digest) {
      throw new Error('The source changed. Review the cited table before updating the scores.');
    }
    if (createHash('sha256').update(new Uint8Array(await fetchBytes('https://raw.githubusercontent.com/Microsoft/DynSP/HEAD/README.md'))).digest('hex') !== 'ef7b771e644c80aa3fee976a5b56a7565b283dc54ad8994ffbeac6847232b9a3') {
      throw new Error('The supplementary source changed. Review the cited table before updating the scores.');
    }
    if (createHash('sha256').update(new Uint8Array(await fetchBytes('https://aclanthology.org/2020.acl-main.398.pdf'))).digest('hex') !== '714b8c082cde7d237a8b4bc752f30d58b8ef3169e07fdeabe1905dade8be2954') {
      throw new Error('The supplementary source changed. Review the cited table before updating the scores.');
    }
    if (createHash('sha256').update(new Uint8Array(await fetchBytes('https://aclanthology.org/2020.findings-emnlp.27.pdf'))).digest('hex') !== 'bbdfb95f082f08371e7f91e29be0d2ffe2a4cd2a4cfaeea6adc3c2b8a1b0e188') {
      throw new Error('The supplementary source changed. Review the cited table before updating the scores.');
    }
    if (createHash('sha256').update(new Uint8Array(await fetchBytes('https://aclanthology.org/2021.emnlp-main.600.pdf'))).digest('hex') !== '0b3c6e3e8d2250ebaffb67586770daf942914bca23b3b1a95b6b50b88b1462e7') {
      throw new Error('The supplementary source changed. Review the cited table before updating the scores.');
    }
    if (createHash('sha256').update(new Uint8Array(await fetchBytes('https://aclanthology.org/2022.acl-long.40.pdf'))).digest('hex') !== 'e48b83a8ca2b903475f01a06a6fe2f0ddec179c962af6c4a07ba7d303ca991e0') {
      throw new Error('The supplementary source changed. Review the cited table before updating the scores.');
    }
    const rows: LeaderboardRow[] = [
      {"model": "FP", "score": 34.1, "setting": "Modified floating parser", "metrics": {"sequences": 7.2, "position1": 52.6, "position2": 25.6, "position3": 25.9}, "link": "https://aclanthology.org/P17-1167.pdf#page=8"},
      {"model": "NP", "score": 39.4, "setting": "Neural programmer", "metrics": {"sequences": 10.8, "position1": 58.9, "position2": 35.9, "position3": 24.6}, "link": "https://aclanthology.org/P17-1167.pdf#page=8"},
      {"model": "DynSP", "score": 41.97, "setting": "Independent questions, beam 15, checkpoint 20", "link": "https://github.com/Microsoft/DynSP#dynsp-dynamic-neural-semantic-parser", "metrics": {"sequences": 10.15, "sequencesCorrect": 104, "sequencesTotal": 1025, "answersCorrect": 1264, "answersTotal": 3012, "position1": 70.93, "position1Correct": 727, "position1Total": 1025, "position2": 35.84, "position2Correct": 367, "position2Total": 1024, "position3": 20.06, "position3Correct": 137, "position3Total": 683, "position4": 12.23, "position4Correct": 28, "position4Total": 229, "position5": 13.16, "position5Correct": 5, "position5Total": 38, "position6": 0, "position6Correct": 0, "position6Total": 9, "position7": 0, "position7Correct": 0, "position7Total": 4}},
      {"model": "FP+", "score": 33.2, "setting": "Concatenated questions", "metrics": {"sequences": 7.7, "position1": 51.4, "position2": 22.2, "position3": 22.3}, "link": "https://aclanthology.org/P17-1167.pdf#page=8"},
      {"model": "NP+", "score": 40.2, "setting": "Concatenated questions", "metrics": {"sequences": 11.8, "position1": 60, "position2": 35.9, "position3": 25.5}, "link": "https://aclanthology.org/P17-1167.pdf#page=8"},
      {"model": "DynSP*", "score": 44.65, "setting": "Subsequent action, beam 15, checkpoint 18", "link": "https://github.com/Microsoft/DynSP#dynsp-dynamic-neural-semantic-parser", "metrics": {"sequences": 12.78, "sequencesCorrect": 131, "sequencesTotal": 1025, "answersCorrect": 1345, "answersTotal": 3012, "position1": 70.44, "position1Correct": 722, "position1Total": 1025, "position2": 41.11, "position2Correct": 421, "position2Total": 1024, "position3": 23.57, "position3Correct": 161, "position3Total": 683, "position4": 13.97, "position4Correct": 32, "position4Total": 229, "position5": 18.42, "position5Correct": 7, "position5Total": 38, "position6": 11.11, "position6Correct": 1, "position6Total": 9, "position7": 25, "position7Correct": 1, "position7Total": 4}},
      {"model": "TAPAS Large", "score": 67.2, "setting": "Herzig et al., table pre-training", "trials": 5, "params": 0.34, "metrics": {"sequences": 40.4, "position1": 78.2, "position2": 66, "position3": 59.7, "allIqr": 0.5, "sequencesIqr": 0.9, "allDev": 64.9, "allDevIqr": 0.5, "sequencesDev": 40, "sequencesDevIqr": 1}, "link": "https://aclanthology.org/2020.acl-main.398.pdf#page=7"},
      {"model": "TAPAS Base", "score": 64, "setting": "Eisenschlos et al. 2020, Masked language modeling", "trials": 9, "params": 0.11, "metrics": {"allDev": 60, "allDevIqr": 0.3, "allIqr": 0.2, "sequencesDev": 35.3, "sequencesDevIqr": 0.7, "sequences": 34.6, "sequencesIqr": 0, "position1Dev": 72.4, "position1DevIqr": 0.4, "position1": 79.2, "position1Iqr": 0.6, "position2Dev": 59.7, "position2DevIqr": 0.4, "position2": 61.2, "position2Iqr": 0.4, "position3Dev": 50.5, "position3DevIqr": 1.1, "position3": 55.6, "position3Iqr": 0.7}, "link": "https://aclanthology.org/2020.findings-emnlp.27.pdf#page=16"},
      {"model": "TAPAS Base", "score": 65, "setting": "Eisenschlos et al. 2020, Counterfactual", "trials": 9, "params": 0.11, "metrics": {"allDev": 63.2, "allDevIqr": 0.7, "allIqr": 0.5, "sequencesDev": 39.3, "sequencesDevIqr": 0.6, "sequences": 36.5, "sequencesIqr": 0.6, "position1Dev": 74.7, "position1DevIqr": 0.3, "position1": 78.4, "position1Iqr": 0.4, "position2Dev": 63.8, "position2DevIqr": 1.2, "position2": 63.7, "position2Iqr": 0.3, "position3Dev": 52.4, "position3DevIqr": 0.7, "position3": 57.5, "position3Iqr": 0.7}, "link": "https://aclanthology.org/2020.findings-emnlp.27.pdf#page=16"},
      {"model": "TAPAS Base", "score": 67.4, "setting": "Eisenschlos et al. 2020, Synthetic", "trials": 9, "params": 0.11, "metrics": {"allDev": 64.1, "allDevIqr": 0.4, "allIqr": 0.2, "sequencesDev": 41.6, "sequencesDevIqr": 0.8, "sequences": 39.8, "sequencesIqr": 0.4, "position1Dev": 75.3, "position1DevIqr": 0.7, "position1": 79.3, "position1Iqr": 0.1, "position2Dev": 64.4, "position2DevIqr": 0.6, "position2": 66.2, "position2Iqr": 0.2, "position3Dev": 55.8, "position3DevIqr": 0.7, "position3": 60.2, "position3Iqr": 0.6}, "link": "https://aclanthology.org/2020.findings-emnlp.27.pdf#page=16"},
      {"model": "TAPAS Base", "score": 67.9, "setting": "Eisenschlos et al. 2020, Counterfactual and synthetic", "trials": 9, "params": 0.11, "metrics": {"allDev": 64.5, "allDevIqr": 0.2, "allIqr": 0.3, "sequencesDev": 40.2, "sequencesDevIqr": 0.4, "sequences": 40.5, "sequencesIqr": 0.7, "position1Dev": 75.6, "position1DevIqr": 0.3, "position1": 79.3, "position1Iqr": 0.3, "position2Dev": 65.3, "position2DevIqr": 0.6, "position2": 67, "position2Iqr": 0.3, "position3Dev": 55.4, "position3DevIqr": 0.5, "position3": 61.1, "position3Iqr": 0.9}, "link": "https://aclanthology.org/2020.findings-emnlp.27.pdf#page=16"},
      {"model": "TAPAS Large", "score": 71, "setting": "Eisenschlos et al. 2020, Counterfactual and synthetic", "trials": 9, "params": 0.34, "metrics": {"allDev": 68, "allDevIqr": 0.2, "allIqr": 0.4, "sequencesDev": 45.8, "sequencesDevIqr": 0.3, "sequences": 44.8, "sequencesIqr": 0.8, "position1Dev": 77.7, "position1DevIqr": 0.6, "position1": 80.9, "position1Iqr": 0.5, "position2Dev": 68.8, "position2DevIqr": 0.4, "position2": 70.6, "position2Iqr": 0.3, "position3Dev": 59.6, "position3DevIqr": 0.5, "position3": 64, "position3Iqr": 0.3}, "link": "https://aclanthology.org/2020.findings-emnlp.27.pdf#page=16"},
      {"model": "MATE Large", "score": 71.6, "setting": "No intermediate training", "trials": 5, "params": 0.34, "metrics": {"allIqr": 0.1, "sequences": 46.4, "sequencesIqr": 0.3, "allDev": 67, "allDevIqr": 0.1, "sequencesDev": 43.2, "sequencesDevIqr": 0.2}, "link": "https://aclanthology.org/2021.emnlp-main.600.pdf#page=7"},
      {"model": "MATE Large", "score": 71.7, "setting": "Counterfactual and synthetic", "trials": 5, "params": 0.34, "metrics": {"allIqr": 0.4, "sequences": 46.1, "sequencesIqr": 0.4, "allDev": 68, "allDevIqr": 0.4, "sequencesDev": 44.9, "sequencesDevIqr": 0.4}, "link": "https://aclanthology.org/2021.emnlp-main.600.pdf#page=7"},
      {"model": "TAPAS Base", "score": 61.1, "setting": "TableFormer study, no intermediate training", "trials": 5, "params": 0.11, "metrics": {"sequences": 31.3, "perturbed": 57.4, "variation": 14}, "link": "https://aclanthology.org/2022.acl-long.40.pdf#page=5"},
      {"model": "TableFormer Base", "score": 66.7, "setting": "TableFormer study, no intermediate training", "trials": 5, "metrics": {"sequences": 39.7, "perturbed": 66.7, "variation": 0.2}, "link": "https://aclanthology.org/2022.acl-long.40.pdf#page=5"},
      {"model": "TAPAS Large", "score": 66.8, "setting": "TableFormer study, no intermediate training", "trials": 5, "params": 0.34, "metrics": {"sequences": 39.9, "perturbed": 60.5, "variation": 15.1}, "link": "https://aclanthology.org/2022.acl-long.40.pdf#page=5"},
      {"model": "TableFormer Large", "score": 70.3, "setting": "TableFormer study, no intermediate training", "trials": 5, "metrics": {"sequences": 44.8, "perturbed": 70.3, "variation": 0.1}, "link": "https://aclanthology.org/2022.acl-long.40.pdf#page=5"},
      {"model": "TAPAS Base", "score": 67.5, "setting": "TableFormer study, intermediate training", "trials": 5, "params": 0.11, "metrics": {"sequences": 38.8, "perturbed": 61, "variation": 14.3}, "link": "https://aclanthology.org/2022.acl-long.40.pdf#page=5"},
      {"model": "TableFormer Base", "score": 69.4, "setting": "TableFormer study, intermediate training", "trials": 5, "metrics": {"sequences": 43.5, "perturbed": 69.3, "variation": 0.1}, "link": "https://aclanthology.org/2022.acl-long.40.pdf#page=5"},
      {"model": "TAPAS Large", "score": 70.6, "setting": "TableFormer study, intermediate training", "trials": 5, "params": 0.34, "metrics": {"sequences": 43.9, "perturbed": 66.1, "variation": 10.8}, "link": "https://aclanthology.org/2022.acl-long.40.pdf#page=5"},
      {"model": "TableFormer Large", "score": 72.4, "setting": "TableFormer study, intermediate training", "trials": 5, "metrics": {"sequences": 47.5, "denotation": 75.9, "perturbed": 72.3, "variation": 0.1}, "link": "https://aclanthology.org/2022.acl-long.40.pdf#page=5"},
      {"model": "TAPAS Base", "score": 63.4, "setting": "Training with 1 shuffled copy per table", "trials": 5, "params": 0.11, "metrics": {"sequences": 34.6, "perturbed": 63.4, "variation": 9.9}, "link": "https://aclanthology.org/2022.acl-long.40.pdf#page=8"},
      {"model": "TAPAS Base", "score": 64.6, "setting": "Training with 2 shuffled copies per table", "trials": 5, "params": 0.11, "metrics": {"sequences": 35.6, "perturbed": 64.5, "variation": 8.4}, "link": "https://aclanthology.org/2022.acl-long.40.pdf#page=8"},
      {"model": "TAPAS Base", "score": 65.1, "setting": "Training with 4 shuffled copies per table", "trials": 5, "params": 0.11, "metrics": {"sequences": 37, "perturbed": 65, "variation": 8.1}, "link": "https://aclanthology.org/2022.acl-long.40.pdf#page=8"},
      {"model": "TAPAS Base", "score": 65.1, "setting": "Training with 8 shuffled copies per table", "trials": 5, "params": 0.11, "metrics": {"sequences": 37.3, "perturbed": 64.3, "variation": 7.2}, "link": "https://aclanthology.org/2022.acl-long.40.pdf#page=8"},
      {"model": "TAPAS Base", "score": 62.4, "setting": "Training with 16 shuffled copies per table", "trials": 5, "params": 0.11, "metrics": {"sequences": 33.6, "perturbed": 62.2, "variation": 7}, "link": "https://aclanthology.org/2022.acl-long.40.pdf#page=8"},
    ];
    return checked(rows, 27);
  },
};
export default board;
