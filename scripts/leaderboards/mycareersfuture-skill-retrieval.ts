// MyCareersFuture Skill Retrieval. Bhola et al. Tables 2 to 4, JobXMLC Tables 2 and 4 to 7, ESCOXLM-R Table 2.
// The score is mean reciprocal rank of the first correct skill. Each row identifies the study. The studies report the same split proportions and use their own preprocessing and training.
// The source digest guards the reviewed values. Recheck the table if it changes.
import { createHash } from 'node:crypto';
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchBytes } from '../lib/util.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';

const feed = 'https://aclanthology.org/2020.coling-main.513.pdf';
const digest = 'a65aaa9c8eb7800d0e5973299e4a7c02235221e4edaf7c9ab19087934880159a';
const board: Leaderboard = {
  benchmark: 'mycareersfuture-skill-retrieval',
  static: 'paper',
  url: 'https://aclanthology.org/2020.coling-main.513/',
  feed,
  terms: "The ACL Anthology hosts the paper. See https://aclanthology.org/faq/copyright/ for rights and attribution.",
  headline: "The score is mean reciprocal rank of the first correct skill. Each row identifies the study. The studies report the same split proportions and use their own preprocessing and training.",
  stats: {
    "r5": {"name": "Recall@5", "unit": "%", "better": "higher"},
    "r10": {"name": "Recall@10", "unit": "%", "better": "higher"},
    "r30": {"name": "Recall@30", "unit": "%", "better": "higher"},
    "r50": {"name": "Recall@50", "unit": "%", "better": "higher"},
    "r100": {"name": "Recall@100", "unit": "%", "better": "higher"},
    "n5": {"name": "nDCG@5", "unit": "%", "better": "higher"},
    "n10": {"name": "nDCG@10", "unit": "%", "better": "higher"},
    "n30": {"name": "nDCG@30", "unit": "%", "better": "higher"},
    "n50": {"name": "nDCG@50", "unit": "%", "better": "higher"},
    "n100": {"name": "nDCG@100", "unit": "%", "better": "higher"},
    "p5": {"name": "Precision@5", "unit": "%", "better": "higher"},
    "p10": {"name": "Precision@10", "unit": "%", "better": "higher"},
    "p30": {"name": "Precision@30", "unit": "%", "better": "higher"},
    "train": {"name": "Training time", "unit": "hours", "better": "lower"},
    "predict": {"name": "Prediction time", "unit": "ms", "better": "lower"},
    "eim": {"name": "Explicit inference measure", "unit": "score", "better": "higher"},
    "riim": {"name": "Relative implicit inference measure", "unit": "score", "better": "higher"},
    "reim": {"name": "Relative explicit inference measure", "unit": "score", "better": "higher"},
    "sd": {"name": "MRR standard deviation", "unit": "score"},
    "coldStart0": {"name": "Cold start, precision@5", "unit": "%", "better": "higher"},
    "coldStart1": {"name": "Cold start, recall@5", "unit": "%", "better": "higher"},
    "coldStart2": {"name": "Cold start, MRR", "unit": "score", "better": "higher"},
    "warmStartPartialSkillLabels0": {"name": "Warm start, partial skill labels, precision@5", "unit": "%", "better": "higher"},
    "warmStartPartialSkillLabels1": {"name": "Warm start, partial skill labels, recall@5", "unit": "%", "better": "higher"},
    "warmStartPartialSkillLabels2": {"name": "Warm start, partial skill labels, MRR", "unit": "score", "better": "higher"},
  },
  async fetch() {
    const source = await fetchBytes(feed);
    if (createHash('sha256').update(new Uint8Array(source)).digest('hex') !== digest) {
      throw new Error('The source changed. Review the cited table before updating the scores.');
    }
    if (createHash('sha256').update(new Uint8Array(await fetchBytes('https://aclanthology.org/2023.findings-eacl.163.pdf'))).digest('hex') !== 'd5247b59d428dd3c59d1bb5e54bed2a98b93288debf7f6170c2933a6bc7f5d11') {
      throw new Error('The supplementary source changed. Review the cited table before updating the scores.');
    }
    if (createHash('sha256').update(new Uint8Array(await fetchBytes('https://aclanthology.org/2023.acl-long.662.pdf'))).digest('hex') !== 'd60f0790d1fbafa0a5560bf59aff015511682dc1abbd5144d950e7943bb6d6da') {
      throw new Error('The supplementary source changed. Review the cited table before updating the scores.');
    }
    const rows: LeaderboardRow[] = [
      {"model": "CNN-Kim (MyCareersFuture)", "score": 0.8195, "setting": "Bhola et al., without bootstrapping", "metrics": {"r5": 16.38, "r10": 29.59, "r30": 59.6, "r50": 70.4, "r100": 82.47, "n5": 28.21, "n10": 40.23, "n30": 60.6, "n50": 66.37, "n100": 71.96}, "link": "https://aclanthology.org/2020.coling-main.513.pdf#page=6"},
      {"model": "LSTM (MyCareersFuture)", "score": 0.8417, "setting": "Bhola et al., without bootstrapping", "metrics": {"r5": 16.83, "r10": 29.35, "r30": 57.09, "r50": 68.65, "r100": 81.46, "n5": 29.27, "n10": 40.68, "n30": 59.43, "n50": 65.61, "n100": 71.53}, "link": "https://aclanthology.org/2020.coling-main.513.pdf#page=6"},
      {"model": "BiLSTM (MyCareersFuture)", "score": 0.8565, "setting": "Bhola et al., without bootstrapping", "metrics": {"r5": 17.51, "r10": 31.19, "r30": 61.77, "r50": 73.25, "r100": 84.89, "n5": 30.32, "n10": 42.77, "n30": 63.5, "n50": 69.64, "n100": 75.04}, "link": "https://aclanthology.org/2020.coling-main.513.pdf#page=6"},
      {"model": "BiGRU (MyCareersFuture)", "score": 0.8716, "setting": "Bhola et al., without bootstrapping", "metrics": {"r5": 17.73, "r10": 31.27, "r30": 60.84, "r50": 72.8, "r100": 84.88, "n5": 30.8, "n10": 43.11, "n30": 63.09, "n50": 69.49, "n100": 75.09}, "link": "https://aclanthology.org/2020.coling-main.513.pdf#page=6"},
      {"model": "BiGRU with CSA (MyCareersFuture)", "score": 0.884, "setting": "Bhola et al., without bootstrapping", "metrics": {"r5": 18.34, "r10": 32.52, "r30": 64.19, "r50": 75.75, "r100": 87.02, "n5": 31.71, "n10": 44.62, "n30": 66.04, "n50": 72.23, "n100": 77.46}, "link": "https://aclanthology.org/2020.coling-main.513.pdf#page=6"},
      {"model": "BERT-XMLC (MyCareersFuture)", "score": 0.9019, "setting": "Bhola et al., without bootstrapping", "metrics": {"r5": 19.6, "r10": 35.58, "r30": 70.1, "r50": 80.91, "r100": 90.26, "n5": 33.64, "n10": 48.18, "n30": 71.66, "n50": 77.45, "n100": 81.79}, "link": "https://aclanthology.org/2020.coling-main.513.pdf#page=6"},
      {"model": "BiGRU with CSA + CAB (MyCareersFuture)", "score": 0.8995, "setting": "Bhola et al., bootstrapping", "metrics": {"r5": 18.93, "r10": 33.84, "r30": 66.36, "r50": 77.66, "r100": 88.28, "n5": 32.72, "n10": 46.28, "n30": 68.33, "n50": 74.38, "n100": 79.3}, "link": "https://aclanthology.org/2020.coling-main.513.pdf#page=6"},
      {"model": "BERT-XMLC + CAB (MyCareersFuture)", "score": 0.9049, "setting": "Bhola et al., bootstrapping", "metrics": {"r5": 21.67, "r10": 40.49, "r30": 79.59, "r50": 86.6, "r100": 92.24, "n5": 35.93, "n10": 52.84, "n30": 79.32, "n50": 82.96, "n100": 85.41}, "link": "https://aclanthology.org/2020.coling-main.513.pdf#page=6"},
      {"model": "CNN (MyCareersFuture)", "score": 0.77, "setting": "JobXMLC study", "metrics": {"r5": 14.17, "r10": 23.58, "r30": 45.34, "p5": 56.67, "p10": 47.17, "p30": 30.23, "n5": 28.21, "n10": 40.23, "n30": 60.6, "n50": 66.37, "n100": 71.96}, "link": "https://aclanthology.org/2023.findings-eacl.163.pdf#page=6"},
      {"model": "LSTM (MyCareersFuture)", "score": 0.7, "setting": "JobXMLC study", "metrics": {"r5": 11.67, "r10": 18.44, "r30": 35.02, "p5": 46.67, "p10": 36.89, "p30": 23.34, "n5": 29.27, "n10": 40.66, "n30": 59.43, "n50": 69.61, "n100": 71.53}, "link": "https://aclanthology.org/2023.findings-eacl.163.pdf#page=6"},
      {"model": "BiLSTM (MyCareersFuture)", "score": 0.76, "setting": "JobXMLC study", "metrics": {"r5": 13.02, "r10": 21.37, "r30": 41.54, "p5": 52.07, "p10": 42.75, "p30": 27.7, "n5": 30.32, "n10": 48.07, "n30": 44.55, "n50": 50.3, "n100": 57.04}, "link": "https://aclanthology.org/2023.findings-eacl.163.pdf#page=6"},
      {"model": "BiGRU (MyCareersFuture)", "score": 0.76, "setting": "JobXMLC study", "metrics": {"r5": 13.98, "r10": 23.43, "r30": 44.41, "p5": 55.94, "p10": 46.87, "p30": 29.61, "n5": 30.83, "n10": 50.52, "n30": 46.45, "n50": 52.37, "n100": 59.15}, "link": "https://aclanthology.org/2023.findings-eacl.163.pdf#page=6"},
      {"model": "BERT-XMLC (MyCareersFuture)", "score": 0.83, "setting": "JobXMLC study", "metrics": {"r5": 15.27, "r10": 25.96, "r30": 51.18, "p5": 61.06, "p10": 51.92, "p30": 39.32, "n5": 28.05, "n10": 38.81, "n30": 57.62, "n50": 64.68, "n100": 71.28, "train": 5.5, "predict": 1200}, "link": "https://aclanthology.org/2023.findings-eacl.163.pdf#page=6"},
      {"model": "BERT-XMLC + CAB (MyCareersFuture)", "score": 0.85, "setting": "JobXMLC study", "metrics": {"r5": 16.72, "r10": 29.45, "r30": 58.98, "p5": 66.87, "p10": 58.9, "p30": 41.21, "n5": 29.13, "n10": 40.74, "n30": 60.6, "n50": 67.51, "n100": 73.74, "train": 9.2, "predict": 1200, "eim": 115.89, "riim": 64.6, "reim": 25.73}, "link": "https://aclanthology.org/2023.findings-eacl.163.pdf#page=6"},
      {"model": "GalaXC", "score": 0.82, "setting": "JobXMLC study", "metrics": {"r5": 16.31, "r10": 28.34, "r30": 54.16, "p5": 65.25, "p10": 56.7, "p30": 36.11, "n5": 32.86, "n10": 44.51, "n30": 63.73, "n50": 70.11, "n100": 74.77}, "link": "https://aclanthology.org/2023.findings-eacl.163.pdf#page=6"},
      {"model": "JobXMLC", "score": 0.9, "setting": "JobXMLC study", "metrics": {"r5": 18.29, "r10": 32.33, "r30": 63.18, "p5": 73.2, "p10": 64.66, "p30": 42.22, "n5": 37.91, "n10": 49.63, "n30": 67.83, "n50": 73.81, "n100": 78.94, "train": 0.51, "predict": 1.89, "eim": 121.09, "riim": 66.36, "reim": 33.04, "coldStart0": 72.86, "coldStart1": 18.26, "coldStart2": 0.89, "warmStartPartialSkillLabels0": 75.76, "warmStartPartialSkillLabels1": 22.09, "warmStartPartialSkillLabels2": 0.91}, "link": "https://aclanthology.org/2023.findings-eacl.163.pdf#page=6"},
      {"model": "BERT (MyCareersFuture)", "score": 0.902, "setting": "ESCOXLM-R study, no bootstrapping, no bottleneck", "metrics": {"sd": 0.002}, "link": "https://aclanthology.org/2023.acl-long.662.pdf#page=6"},
      {"model": "XLM-R-large (MyCareersFuture)", "score": 0.905, "setting": "ESCOXLM-R study, no bootstrapping", "metrics": {"sd": 0.003}, "link": "https://aclanthology.org/2023.acl-long.662.pdf#page=6"},
      {"model": "XLM-R-large + DAPT (MyCareersFuture)", "score": 0.9, "setting": "ESCOXLM-R study, no bootstrapping", "metrics": {"sd": 0.003}, "link": "https://aclanthology.org/2023.acl-long.662.pdf#page=6"},
      {"model": "ESCOXLM-R (MyCareersFuture)", "score": 0.907, "setting": "ESCOXLM-R study, no bootstrapping", "metrics": {"sd": 0.002}, "link": "https://aclanthology.org/2023.acl-long.662.pdf#page=6"},
    ];
    return checked(rows, 20);
  },
};
export default board;
