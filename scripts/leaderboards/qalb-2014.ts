// QALB 2014. Tables 5 to 10, the 2014 and 2015 system reports and Kwon et al. Tables 2 to 5, 7, 8, 15 and 16 and Figures 3 and 4.
// The score is edit F1 on the 968 native-writer test comments. The settings distinguish official 2014 submissions, later studies and training variants. Development scores and alternate scoring rules appear separately.
// The source digest guards the reviewed values. Recheck the table if it changes.
import { createHash } from 'node:crypto';
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchBytes } from '../lib/util.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';

const feed = 'https://aclanthology.org/W14-3605.pdf';
const digest = '73eb4f9a9208f16eb627a5b59ea5b365243c826f28ac4f931fec0acad5d3c111';
const board: Leaderboard = {
  benchmark: 'qalb-2014',
  static: 'paper',
  url: 'https://aclanthology.org/W14-3605/',
  feed,
  terms: "The ACL Anthology hosts the paper. See https://aclanthology.org/faq/copyright/ for rights and attribution.",
  headline: "The score is edit F1 on the 968 native-writer test comments. The settings distinguish official 2014 submissions, later studies and training variants. Development scores and alternate scoring rules appear separately.",
  parts: {
    "aretaoh": {"name": "OH", "unit": "%", "better": "higher", "group": "ARETA error F1"},
    "aretaot": {"name": "OT", "unit": "%", "better": "higher", "group": "ARETA error F1"},
    "aretaoa": {"name": "OA", "unit": "%", "better": "higher", "group": "ARETA error F1"},
    "aretaow": {"name": "OW", "unit": "%", "better": "higher", "group": "ARETA error F1"},
    "aretaog": {"name": "OG", "unit": "%", "better": "higher", "group": "ARETA error F1"},
    "aretaoc": {"name": "OC", "unit": "%", "better": "higher", "group": "ARETA error F1"},
    "aretaor": {"name": "OR", "unit": "%", "better": "higher", "group": "ARETA error F1"},
    "aretaod": {"name": "OD", "unit": "%", "better": "higher", "group": "ARETA error F1"},
    "aretaom": {"name": "OM", "unit": "%", "better": "higher", "group": "ARETA error F1"},
    "aretami": {"name": "MI", "unit": "%", "better": "higher", "group": "ARETA error F1"},
    "aretamt": {"name": "MT", "unit": "%", "better": "higher", "group": "ARETA error F1"},
    "aretaxc": {"name": "XC", "unit": "%", "better": "higher", "group": "ARETA error F1"},
    "aretaxf": {"name": "XF", "unit": "%", "better": "higher", "group": "ARETA error F1"},
    "aretaxg": {"name": "XG", "unit": "%", "better": "higher", "group": "ARETA error F1"},
    "aretaxn": {"name": "XN", "unit": "%", "better": "higher", "group": "ARETA error F1"},
    "aretaxt": {"name": "XT", "unit": "%", "better": "higher", "group": "ARETA error F1"},
    "aretaxm": {"name": "XM", "unit": "%", "better": "higher", "group": "ARETA error F1"},
    "aretasw": {"name": "SW", "unit": "%", "better": "higher", "group": "ARETA error F1"},
    "aretasf": {"name": "SF", "unit": "%", "better": "higher", "group": "ARETA error F1"},
    "aretapc": {"name": "PC", "unit": "%", "better": "higher", "group": "ARETA error F1"},
    "aretapt": {"name": "PT", "unit": "%", "better": "higher", "group": "ARETA error F1"},
    "aretapm": {"name": "PM", "unit": "%", "better": "higher", "group": "ARETA error F1"},
    "aretamg": {"name": "MG", "unit": "%", "better": "higher", "group": "ARETA error F1"},
    "aretasp": {"name": "SP", "unit": "%", "better": "higher", "group": "ARETA error F1"},
  },
  stats: {
    "p": {"name": "Precision", "unit": "%", "better": "higher"},
    "r": {"name": "Recall", "unit": "%", "better": "higher"},
    "f05": {"name": "F0.5", "unit": "%", "better": "higher"},
    "devP": {"name": "Development precision", "unit": "%", "better": "higher"},
    "devR": {"name": "Development recall", "unit": "%", "better": "higher"},
    "devF1": {"name": "Development F1", "unit": "%", "better": "higher"},
    "rank": {"name": "Official test rank", "unit": "count", "better": "lower"},
    "devRank": {"name": "Development rank", "unit": "count", "better": "lower"},
    "noPunctP": {"name": "No punctuation, precision", "unit": "%", "better": "higher"},
    "noPunctR": {"name": "No punctuation, recall", "unit": "%", "better": "higher"},
    "noPunctF1": {"name": "No punctuation, F1", "unit": "%", "better": "higher"},
    "noPunctF05": {"name": "No punctuation, F0.5", "unit": "%", "better": "higher"},
    "noAlifP": {"name": "No Alif/Ya errors, precision", "unit": "%", "better": "higher"},
    "noAlifR": {"name": "No Alif/Ya errors, recall", "unit": "%", "better": "higher"},
    "noAlifF1": {"name": "No Alif/Ya errors, F1", "unit": "%", "better": "higher"},
    "noAlifF05": {"name": "No Alif/Ya errors, F0.5", "unit": "%", "better": "higher"},
    "neitherP": {"name": "Neither error type, precision", "unit": "%", "better": "higher"},
    "neitherR": {"name": "Neither error type, recall", "unit": "%", "better": "higher"},
    "neitherF1": {"name": "Neither error type, F1", "unit": "%", "better": "higher"},
    "neitherF05": {"name": "Neither error type, F0.5", "unit": "%", "better": "higher"},
    "pSd": {"name": "Precision standard deviation", "unit": "%"},
    "rSd": {"name": "Recall standard deviation", "unit": "%"},
    "f05Sd": {"name": "F0.5 standard deviation", "unit": "%"},
    "noPunctPSd": {"name": "No punctuation, precision standard deviation", "unit": "%"},
    "noPunctRSd": {"name": "No punctuation, recall standard deviation", "unit": "%"},
    "noPunctF1Sd": {"name": "No punctuation, F1 standard deviation", "unit": "%"},
    "noPunctF05Sd": {"name": "No punctuation, F0.5 standard deviation", "unit": "%"},
    "noAlifPSd": {"name": "No Alif/Ya errors, precision standard deviation", "unit": "%"},
    "noAlifRSd": {"name": "No Alif/Ya errors, recall standard deviation", "unit": "%"},
    "noAlifF1Sd": {"name": "No Alif/Ya errors, F1 standard deviation", "unit": "%"},
    "noAlifF05Sd": {"name": "No Alif/Ya errors, F0.5 standard deviation", "unit": "%"},
    "neitherPSd": {"name": "Neither error type, precision standard deviation", "unit": "%"},
    "neitherRSd": {"name": "Neither error type, recall standard deviation", "unit": "%"},
    "neitherF1Sd": {"name": "Neither error type, F1 standard deviation", "unit": "%"},
    "neitherF05Sd": {"name": "Neither error type, F0.5 standard deviation", "unit": "%"},
    "sd": {"name": "F1 standard deviation", "unit": "%"},
    "aretamicroAvg": {"name": "ARETA micro avg F1", "unit": "%", "better": "higher"},
    "aretamacroAvg": {"name": "ARETA macro avg F1", "unit": "%", "better": "higher"},
    "aretaweightedAvg": {"name": "ARETA weighted avg F1", "unit": "%", "better": "higher"},
  },
  async fetch() {
    const source = await fetchBytes(feed);
    if (createHash('sha256').update(new Uint8Array(source)).digest('hex') !== digest) {
      throw new Error('The source changed. Review the cited table before updating the scores.');
    }
    if (createHash('sha256').update(new Uint8Array(await fetchBytes('https://aclanthology.org/W15-3215.pdf'))).digest('hex') !== '8ad84e57532c68b7410003364c4f731aa81e696619f864d664e74bda437a04a4') {
      throw new Error('The supplementary source changed. Review the cited table before updating the scores.');
    }
    if (createHash('sha256').update(new Uint8Array(await fetchBytes('https://aclanthology.org/W15-3217.pdf'))).digest('hex') !== '2f8109b400afca54e9bf5c25a79edbbfb18e70fec7ec266ab645592689fde74a') {
      throw new Error('The supplementary source changed. Review the cited table before updating the scores.');
    }
    if (createHash('sha256').update(new Uint8Array(await fetchBytes('https://aclanthology.org/W15-3219.pdf'))).digest('hex') !== '495cddf7da7a85bca48988a6192226c14b71a2b82d029e2291dda545f1cbdcb7') {
      throw new Error('The supplementary source changed. Review the cited table before updating the scores.');
    }
    if (createHash('sha256').update(new Uint8Array(await fetchBytes('https://aclanthology.org/W15-3221.pdf'))).digest('hex') !== 'fe06cea461bdfc30e051d19f04f4753366e9f62089548c6edf88d3a45ee05acb') {
      throw new Error('The supplementary source changed. Review the cited table before updating the scores.');
    }
    if (createHash('sha256').update(new Uint8Array(await fetchBytes('https://aclanthology.org/2023.arabicnlp-1.9.pdf'))).digest('hex') !== '5318efa92a5378a523401946492be4c5d68a6316a1c6e8176b3469e9370bd9ae') {
      throw new Error('The supplementary source changed. Review the cited table before updating the scores.');
    }
    const rows: LeaderboardRow[] = [
      {"model": "CLMB-1", "score": 67.91, "setting": "Official 2014, Columbia", "submitter": "CLMB", "metrics": {"rank": 1, "p": 73.34, "r": 63.23, "devRank": 2, "devP": 72.22, "devR": 62.79, "devF1": 67.18, "noPunctP": 82.63, "noPunctR": 72.5, "noPunctF1": 77.24, "noAlifP": 64.05, "noAlifR": 50.86, "noAlifF1": 56.7, "neitherP": 76.99, "neitherR": 49.91, "neitherF1": 60.56}, "link": "https://aclanthology.org/W14-3605.pdf#page=6"},
      {"model": "CLMB-2", "score": 66.25, "setting": "Official 2014, Columbia", "submitter": "CLMB", "metrics": {"rank": 2, "p": 70.86, "r": 62.21, "devRank": 3, "devP": 69.49, "devR": 61.73, "devF1": 65.38}, "link": "https://aclanthology.org/W14-3605.pdf#page=6"},
      {"model": "CUFE-1", "score": 65.73, "setting": "Official 2014, Learned correction rules", "submitter": "CUFE", "metrics": {"rank": 3, "p": 87.49, "r": 52.63, "devRank": 1, "devP": 94.11, "devR": 53.74, "devF1": 68.42, "noPunctP": 85.22, "noPunctR": 78.79, "noPunctF1": 81.88, "noAlifP": 83.34, "noAlifR": 36.21, "noAlifF1": 50.48, "neitherP": 80.63, "neitherR": 63.25, "neitherF1": 70.89}, "link": "https://aclanthology.org/W14-3605.pdf#page=6"},
      {"model": "CMUQ-1", "score": 65.42, "setting": "Official 2014, MADAMIRA, clitic rules and phrase-based MT", "submitter": "CMUQ", "metrics": {"rank": 4, "p": 77.97, "r": 56.35, "devRank": 4, "devP": 76.17, "devR": 56.59, "devF1": 64.94, "noPunctP": 82.89, "noPunctR": 68.69, "noPunctF1": 75.12, "noAlifP": 68.32, "noAlifR": 40.51, "noAlifF1": 50.86, "neitherP": 74.25, "neitherR": 41.46, "neitherF1": 53.21}, "link": "https://aclanthology.org/W14-3605.pdf#page=6"},
      {"model": "CLMB-3", "score": 65.22, "setting": "Official 2014, Columbia", "submitter": "CLMB", "metrics": {"rank": 5, "p": 71.45, "r": 60, "devRank": 5, "devP": 69.71, "devR": 59.42, "devF1": 64.15}, "link": "https://aclanthology.org/W14-3605.pdf#page=6"},
      {"model": "QCRI-1", "score": 63.43, "setting": "Official 2014, QCRI cascade, character then case correction", "submitter": "QCRI", "metrics": {"rank": 6, "p": 71.7, "r": 56.86, "devRank": 6, "devP": 70.83, "devR": 57.34, "devF1": 63.38, "noPunctP": 76.74, "noPunctR": 74.93, "noPunctF1": 75.82, "noAlifP": 59.66, "noAlifR": 41.9, "noAlifF1": 49.23, "neitherP": 63.22, "neitherR": 55.1, "neitherF1": 58.88}, "link": "https://aclanthology.org/W14-3605.pdf#page=6"},
      {"model": "GWU-1", "score": 62.25, "setting": "Official 2014, GWU-HASP, configuration 5", "submitter": "GWU", "metrics": {"rank": 7, "p": 75.47, "r": 52.98, "devRank": 9, "devP": 73.15, "devR": 53.18, "devF1": 61.59, "noPunctP": 76.28, "noPunctR": 64.17, "noPunctF1": 69.7, "noAlifP": 64.67, "noAlifR": 39.61, "noAlifF1": 49.13, "neitherP": 59.07, "neitherR": 41.48, "neitherF1": 48.74}, "link": "https://aclanthology.org/W14-3605.pdf#page=6"},
      {"model": "GWU-2", "score": 62.22, "setting": "Official 2014, GWU-HASP, configuration 6", "submitter": "GWU", "metrics": {"rank": 8, "p": 75.34, "r": 52.99, "devRank": 10, "devP": 73.01, "devR": 53.13, "devF1": 61.5}, "link": "https://aclanthology.org/W14-3605.pdf#page=6"},
      {"model": "QCRI-2", "score": 61.57, "setting": "Official 2014, QCRI cascade, case then punctuation", "submitter": "QCRI", "metrics": {"rank": 9, "p": 62.86, "r": 60.32, "devRank": 8, "devP": 62.21, "devR": 61.3, "devF1": 61.75}, "link": "https://aclanthology.org/W14-3605.pdf#page=6"},
      {"model": "YAM-1", "score": 60.42, "setting": "Official 2014, Supervised Arabic spelling correction", "submitter": "YAM", "metrics": {"rank": 10, "p": 63.52, "r": 57.61, "devRank": 14, "devP": 57.81, "devR": 59.19, "devF1": 58.49, "noPunctP": 77.38, "noPunctR": 63.99, "noPunctF1": 70.05, "noAlifP": 50.77, "noAlifR": 43.43, "noAlifF1": 46.81, "neitherP": 64.63, "neitherR": 34.71, "neitherF1": 45.17}, "link": "https://aclanthology.org/W14-3605.pdf#page=6"},
      {"model": "QCRI-3", "score": 59.96, "setting": "Official 2014, QCRI cascade, punctuation, case, punctuation", "submitter": "QCRI", "metrics": {"rank": 11, "p": 60.66, "r": 59.28, "devRank": 12, "devP": 60.47, "devR": 60.65, "devF1": 60.56}, "link": "https://aclanthology.org/W14-3605.pdf#page=6"},
      {"model": "TECH-1", "score": 59.89, "setting": "Official 2014, TECHLIMED statistical MT", "submitter": "TECH", "metrics": {"rank": 12, "p": 73.46, "r": 50.56, "devRank": 13, "devP": 70.86, "devR": 50.04, "devF1": 58.66, "noPunctP": 81.23, "noPunctR": 62.99, "noPunctF1": 70.95, "noAlifP": 59.39, "noAlifR": 34.59, "noAlifF1": 43.72, "neitherP": 64.93, "neitherR": 35.69, "neitherF1": 46.06}, "link": "https://aclanthology.org/W14-3605.pdf#page=6"},
      {"model": "TECH-2", "score": 59.88, "setting": "Official 2014, TECHLIMED statistical MT", "submitter": "TECH", "metrics": {"rank": 13, "p": 73.5, "r": 50.53, "devRank": 15, "devP": 70.66, "devR": 49.65, "devF1": 58.32}, "link": "https://aclanthology.org/W14-3605.pdf#page=6"},
      {"model": "TECH-3", "score": 59.49, "setting": "Official 2014, TECHLIMED statistical MT", "submitter": "TECH", "metrics": {"rank": 14, "p": 72.34, "r": 50.51, "devRank": 16, "devP": 70.65, "devR": 48.83, "devF1": 57.75}, "link": "https://aclanthology.org/W14-3605.pdf#page=6"},
      {"model": "CP13-2", "score": 58.58, "setting": "Official 2014, Supervised pipeline, backoff, phrase MT, reranking and punctuation", "submitter": "CP13", "metrics": {"rank": 15, "p": 76.85, "r": 47.33, "devRank": 7, "devP": 74.85, "devR": 54.15, "devF1": 62.84, "noPunctP": 80.51, "noPunctR": 59.97, "noPunctF1": 68.74, "noAlifP": 65.09, "noAlifR": 28, "noAlifF1": 39.16, "neitherP": 68.67, "neitherR": 25.34, "neitherF1": 37.02}, "link": "https://aclanthology.org/W14-3605.pdf#page=6"},
      {"model": "CP13-1", "score": 51.76, "setting": "Official 2014, Supervised pipeline", "submitter": "CP13", "metrics": {"rank": 16, "p": 77.85, "r": 38.77, "devRank": 11, "devP": 75.73, "devR": 51.33, "devF1": 61.19}, "link": "https://aclanthology.org/W14-3605.pdf#page=6"},
      {"model": "GLTW-1", "score": 35.4, "setting": "Official 2014, Ghalatawi, customized list", "submitter": "GLTW", "metrics": {"rank": 17, "p": 75.15, "r": 23.15, "devRank": 17, "devP": 73.83, "devR": 22.8, "devF1": 34.84, "noPunctP": 65.18, "noPunctR": 34.84, "noPunctF1": 45.41, "noAlifP": 48.52, "noAlifR": 15.29, "noAlifF1": 23.26, "neitherP": 49.25, "neitherR": 26.78, "neitherF1": 34.7}, "link": "https://aclanthology.org/W14-3605.pdf#page=6"},
      {"model": "GLTW-2", "score": 20.96, "setting": "Official 2014, Ghalatawi, standard list", "submitter": "GLTW", "metrics": {"rank": 18, "p": 69.8, "r": 12.33, "devRank": 18, "devP": 67.85, "devR": 11.09, "devF1": 19.06}, "link": "https://aclanthology.org/W14-3605.pdf#page=6"},
      {"model": "QALB 2014 sentence-voting ensemble", "score": 67.97, "setting": "Vote across 18 system outputs, CLMB-1 when all disagree", "models": ["CLMB-1", "CLMB-2", "CUFE-1", "CMUQ-1", "CLMB-3", "QCRI-1", "GWU-1", "GWU-2", "QCRI-2", "YAM-1", "QCRI-3", "TECH-1", "TECH-2", "TECH-3", "CP13-2", "CP13-1", "GLTW-1", "GLTW-2"], "metrics": {"p": 73.96, "r": 62.88}, "link": "https://aclanthology.org/W14-3605.pdf#page=7"},
      {"model": "CUFE (2015)", "score": 66.68, "setting": "2015 study, 2014 test", "metrics": {"devF1": 68.72}, "link": "https://aclanthology.org/W15-3215.pdf#page=4"},
      {"model": "MADAMIRA", "score": 44.69, "setting": "2015 study, Morph", "metrics": {"p": 78.33, "r": 31.27}, "link": "https://aclanthology.org/W15-3217.pdf#page=4"},
      {"model": "QCMUQ (2015)", "score": 14.81, "setting": "2015 study, Rules", "metrics": {"p": 56.92, "r": 8.51}, "link": "https://aclanthology.org/W15-3217.pdf#page=4"},
      {"model": "QCMUQ (2015)", "score": 59.58, "setting": "2015 study, PBMT", "metrics": {"p": 73.29, "r": 50.18}, "link": "https://aclanthology.org/W15-3217.pdf#page=4"},
      {"model": "QCMUQ (2015)", "score": 64.07, "setting": "2015 study, CBMT", "metrics": {"p": 71.96, "r": 57.74}, "link": "https://aclanthology.org/W15-3217.pdf#page=4"},
      {"model": "QCMUQ (2015)", "score": 62.8, "setting": "2015 study, Morph+PBMT", "metrics": {"p": 72.94, "r": 55.14}, "link": "https://aclanthology.org/W15-3217.pdf#page=4"},
      {"model": "QCMUQ (2015)", "score": 65.24, "setting": "2015 study, Morph+CBMT", "metrics": {"p": 71.22, "r": 60.18}, "link": "https://aclanthology.org/W15-3217.pdf#page=4"},
      {"model": "QCMUQ (2015)", "score": 47.19, "setting": "2015 study, Morph+EFST", "metrics": {"p": 72.19, "r": 35.05}, "link": "https://aclanthology.org/W15-3217.pdf#page=4"},
      {"model": "QCMUQ (2015)", "score": 67.91, "setting": "2015 study, Morph+CBMT+Rules", "metrics": {"p": 70.45, "r": 65.55}, "link": "https://aclanthology.org/W15-3217.pdf#page=4"},
      {"model": "QCMUQ (2015)", "score": 68.42, "setting": "2015 study, Morph+CBMT+Rules+EFST", "metrics": {"p": 70.14, "r": 66.79}, "link": "https://aclanthology.org/W15-3217.pdf#page=4"},
      {"model": "SAHSOH", "score": 55.59, "setting": "2015 study, 2014 test", "metrics": {"p": 82.63, "r": 41.89, "devP": 71.4, "devR": 32.1, "devF1": 44.3}, "link": "https://aclanthology.org/W15-3219.pdf#page=4"},
      {"model": "UMMU (2015)", "score": 61.48, "setting": "2015 study, Word SMT", "metrics": {"p": 73.8, "r": 52.69, "devP": 53, "devR": 61.31, "devF1": 38.76}, "link": "https://aclanthology.org/W15-3221.pdf#page=4"},
      {"model": "UMMU (2015)", "score": 6.5, "setting": "2015 study, Character SMT", "metrics": {"p": 59.84, "r": 66.26, "devP": 73.19, "devR": 60.29, "devF1": 66.12}, "link": "https://aclanthology.org/W15-3221.pdf#page=4"},
      {"model": "UMMU (2015)", "score": 63.77, "setting": "2015 study, MADAMIRA and word SMT", "metrics": {"p": 74.33, "r": 55.84, "devP": 73.72, "devR": 56.08, "devF1": 63.71}, "link": "https://aclanthology.org/W15-3221.pdf#page=4"},
      {"model": "UMMU (2015)", "score": 67.53, "setting": "2015 study, MADAMIRA and character SMT", "metrics": {"p": 75.02, "r": 61.39, "devP": 74.15, "devR": 61.86, "devF1": 67.45}, "link": "https://aclanthology.org/W15-3221.pdf#page=4"},
      {"model": "UMMU (2015)", "score": 66.48, "setting": "2015 study, MADAMIRA, word then character SMT", "metrics": {"p": 70.88, "r": 62.59, "devP": 69.96, "devR": 63.18, "devF1": 66.4}, "link": "https://aclanthology.org/W15-3221.pdf#page=5"},
      {"model": "UMMU (2015)", "score": 69.42, "setting": "2015 study, MADAMIRA, character then word SMT", "metrics": {"p": 72.77, "r": 66.36, "devP": 71.63, "devR": 66.68, "devF1": 69.07}, "link": "https://aclanthology.org/W15-3221.pdf#page=5"},
      {"model": "GPT-3.5 Turbo", "score": 53.59, "setting": "Chain of thought, 1-shot", "metrics": {"p": 58.71, "r": 49.29, "f05": 56.55}, "link": "https://aclanthology.org/2023.arabicnlp-1.9.pdf#page=4"},
      {"model": "GPT-3.5 Turbo", "score": 62.41, "setting": "Chain of thought, 3-shot", "metrics": {"p": 64.6, "r": 60.37, "f05": 63.71}, "link": "https://aclanthology.org/2023.arabicnlp-1.9.pdf#page=4"},
      {"model": "GPT-3.5 Turbo", "score": 62.04, "setting": "Chain of thought, 5-shot", "metrics": {"p": 64.7, "r": 59.59, "f05": 63.61}, "link": "https://aclanthology.org/2023.arabicnlp-1.9.pdf#page=4"},
      {"model": "GPT-3.5 Turbo", "score": 55.56, "setting": "Expert prompting, 1-shot", "metrics": {"p": 60.49, "r": 51.37, "f05": 58.42}, "link": "https://aclanthology.org/2023.arabicnlp-1.9.pdf#page=4"},
      {"model": "GPT-3.5 Turbo", "score": 63.54, "setting": "Expert prompting, 3-shot", "metrics": {"p": 65.83, "r": 61.41, "f05": 64.9}, "link": "https://aclanthology.org/2023.arabicnlp-1.9.pdf#page=4"},
      {"model": "GPT-3.5 Turbo", "score": 63.98, "setting": "Expert prompting, 5-shot", "metrics": {"p": 66.53, "r": 61.62, "f05": 65.49, "aretaoh": 89.8, "aretaot": 94.12, "aretaoa": 84.66, "aretaow": 80.79, "aretaog": 55.74, "aretaoc": 28.57, "aretaor": 53.02, "aretaod": 51.89, "aretaom": 44.53, "aretami": 13.25, "aretamt": 7.84, "aretaxc": 46.1, "aretaxf": 17.98, "aretaxg": 19.57, "aretaxn": 25.79, "aretaxt": 3.78, "aretaxm": 4.14, "aretasw": 21.25, "aretasf": 6.67, "aretapc": 56.25, "aretapt": 29.58, "aretapm": 54.21, "aretamg": 75.96, "aretasp": 90.93, "aretamicroAvg": 60.05, "aretamacroAvg": 39.13, "aretaweightedAvg": 66.96}, "link": "https://aclanthology.org/2023.arabicnlp-1.9.pdf#page=4"},
      {"model": "GPT-4", "score": 63.88, "setting": "Chain of thought, 3-shot", "metrics": {"p": 69.31, "r": 59.24, "f05": 67.03}, "link": "https://aclanthology.org/2023.arabicnlp-1.9.pdf#page=4"},
      {"model": "GPT-4", "score": 65.49, "setting": "Chain of thought, 5-shot", "metrics": {"p": 69.46, "r": 61.96, "f05": 67.82, "noAlifP": 58.44, "noAlifR": 51.47, "noAlifF1": 54.73, "noAlifF05": 56.9, "noPunctP": 74.59, "noPunctR": 78.15, "noPunctF1": 76.33, "noPunctF05": 75.28, "neitherP": 60.06, "neitherR": 65.75, "neitherF1": 62.78, "neitherF05": 61.12, "aretaoh": 92.91, "aretaot": 95.58, "aretaoa": 88.93, "aretaow": 86.96, "aretaog": 63.64, "aretaoc": 53.66, "aretaor": 65.96, "aretaod": 59.6, "aretaom": 57.35, "aretami": 20.53, "aretamt": 11.43, "aretaxc": 50.78, "aretaxf": 23.81, "aretaxg": 31.35, "aretaxn": 31.25, "aretaxt": 5.48, "aretaxm": 6.38, "aretasw": 33.38, "aretasf": 3.45, "aretapc": 47.59, "aretapt": 21.4, "aretapm": 52.09, "aretamg": 79.7, "aretasp": 91.61, "aretamicroAvg": 64.51, "aretamacroAvg": 43.51, "aretaweightedAvg": 68.24}, "link": "https://aclanthology.org/2023.arabicnlp-1.9.pdf#page=4"},
      {"model": "Alpaca-7B (QALB fine-tune)", "score": 37.2, "setting": "Instruction tuning, Figure 3", "metrics": {"devP": 42.2, "devR": 31.2, "devF1": 35.88}, "link": "https://aclanthology.org/2023.arabicnlp-1.9.pdf#page=5"},
      {"model": "LLaMA-7B (QALB fine-tune)", "score": 43.2, "setting": "Instruction tuning, Figure 3", "metrics": {"devP": 58.2, "devR": 32.5, "devF1": 41.71}, "link": "https://aclanthology.org/2023.arabicnlp-1.9.pdf#page=5"},
      {"model": "Bactrian-X-LLaMA-7B (QALB fine-tune)", "score": 50.1, "setting": "Instruction tuning, Figure 3", "metrics": {"devP": 58.6, "devR": 41.4, "devF1": 48.52}, "link": "https://aclanthology.org/2023.arabicnlp-1.9.pdf#page=5"},
      {"model": "Bactrian-X-BLOOM-7B (QALB fine-tune)", "score": 52.5, "setting": "Instruction tuning, Figure 3", "metrics": {"devP": 60.8, "devR": 43.8, "devF1": 50.92}, "link": "https://aclanthology.org/2023.arabicnlp-1.9.pdf#page=5"},
      {"model": "Vicuna-13B (QALB fine-tune)", "score": 58.3, "setting": "Instruction tuning, Figure 3", "metrics": {"devP": 63.9, "devR": 51, "devF1": 56.73}, "link": "https://aclanthology.org/2023.arabicnlp-1.9.pdf#page=5"},
      {"model": "mT0 (QALB fine-tune)", "score": 59.12, "setting": "Seq2seq", "trials": 3, "metrics": {"p": 70.76, "pSd": 0.03, "r": 50.78, "rSd": 0.07, "sd": 0.05, "f05": 65.59, "f05Sd": 0.03, "devP": 69.35, "devR": 54.29, "devF1": 60.9}, "link": "https://aclanthology.org/2023.arabicnlp-1.9.pdf#page=7"},
      {"model": "mT5 (QALB fine-tune)", "score": 58.66, "setting": "Seq2seq", "trials": 3, "metrics": {"p": 70.64, "pSd": 0.12, "r": 50.16, "rSd": 0.05, "sd": 0.05, "f05": 65.3, "f05Sd": 0.09, "devP": 69, "devR": 53.2, "devF1": 60.08}, "link": "https://aclanthology.org/2023.arabicnlp-1.9.pdf#page=7"},
      {"model": "AraBART (QALB fine-tune)", "score": 65.18, "setting": "Seq2seq", "trials": 3, "metrics": {"p": 70.71, "pSd": 0.06, "r": 60.46, "rSd": 0.04, "sd": 0.07, "f05": 68.39, "f05Sd": 0.08, "devP": 72, "devR": 61.5, "devF1": 66.34}, "link": "https://aclanthology.org/2023.arabicnlp-1.9.pdf#page=7"},
      {"model": "AraT5v2 (QALB fine-tune)", "score": 67.7, "setting": "Seq2seq", "trials": 3, "metrics": {"p": 73.04, "pSd": 0.1, "r": 63.09, "rSd": 0.15, "sd": 0.12, "f05": 70.81, "f05Sd": 0.11, "devP": 74.5, "devR": 64.5, "devF1": 69.14}, "link": "https://aclanthology.org/2023.arabicnlp-1.9.pdf#page=7"},
      {"model": "ARBERTv2 (QALB fine-tune)", "score": 58.43, "setting": "Seq2edit", "trials": 3, "metrics": {"p": 73.89, "pSd": 0.35, "r": 48.33, "rSd": 0.33, "sd": 0.35, "f05": 66.82, "f05Sd": 0.35, "devP": 73.3, "devR": 47.85, "devF1": 57.9}, "link": "https://aclanthology.org/2023.arabicnlp-1.9.pdf#page=7"},
      {"model": "ARBERTv2 (QALB fine-tune)", "score": 58.07, "setting": "Seq2edit, three-stage", "trials": 3, "metrics": {"p": 74.39, "pSd": 0.22, "r": 47.62, "rSd": 0.3, "sd": 0.29, "f05": 66.87, "f05Sd": 0.26, "devP": 74.65, "devR": 46.7, "devF1": 57.46}, "link": "https://aclanthology.org/2023.arabicnlp-1.9.pdf#page=7"},
      {"model": "MARBERTv2 (QALB fine-tune)", "score": 58.24, "setting": "Seq2edit", "trials": 3, "metrics": {"p": 73.53, "pSd": 0.24, "r": 48.21, "rSd": 0.39, "sd": 0.36, "f05": 66.54, "f05Sd": 0.3, "devP": 72.95, "devR": 47.65, "devF1": 57.65}, "link": "https://aclanthology.org/2023.arabicnlp-1.9.pdf#page=7"},
      {"model": "MARBERTv2 (QALB fine-tune)", "score": 57.14, "setting": "Seq2edit, three-stage", "trials": 3, "metrics": {"p": 74.21, "pSd": 0.16, "r": 46.45, "rSd": 0.25, "sd": 0.24, "f05": 66.29, "f05Sd": 0.2, "devP": 74.55, "devR": 45.75, "devF1": 56.7}, "link": "https://aclanthology.org/2023.arabicnlp-1.9.pdf#page=7"},
      {"model": "AraT5v2 (QALB fine-tune)", "score": 69.6, "setting": "11M, greedy", "trials": 3, "metrics": {"p": 74.09, "pSd": 0.57, "r": 65.63, "rSd": 0.59, "sd": 0.54, "f05": 72.23, "f05Sd": 0.55}, "link": "https://aclanthology.org/2023.arabicnlp-1.9.pdf#page=6"},
      {"model": "AraT5v2 (QALB fine-tune)", "score": 71.87, "setting": "11M, beam 5", "trials": 3, "metrics": {"p": 75.47, "pSd": 1.11, "r": 68.61, "rSd": 1.26, "sd": 1.19, "f05": 73.99, "f05Sd": 1.14}, "link": "https://aclanthology.org/2023.arabicnlp-1.9.pdf#page=6"},
      {"model": "AraT5v2 (QALB fine-tune)", "score": 67.73, "setting": "5M, top-p 0.8, top-k 75, temperature 0.8", "trials": 3, "metrics": {"p": 71.35, "pSd": 0.14, "r": 64.45, "rSd": 0.41, "sd": 0.17, "f05": 69.85, "f05Sd": 0.04, "devP": 75.33, "devR": 67.44, "devF1": 71.17}, "link": "https://aclanthology.org/2023.arabicnlp-1.9.pdf#page=6"},
      {"model": "AraT5v2 (QALB fine-tune)", "score": 70.23, "setting": "10M, top-p 0.8, top-k 75, temperature 0.8", "trials": 3, "metrics": {"p": 73.14, "pSd": 0.26, "r": 67.48, "rSd": 1.07, "sd": 0.15, "f05": 72.37, "f05Sd": 1.05, "devP": 75.9, "devR": 68.33, "devF1": 71.92}, "link": "https://aclanthology.org/2023.arabicnlp-1.9.pdf#page=6"},
      {"model": "AraT5v2 (QALB fine-tune)", "score": 72.9, "setting": "11M, top-p 0.8, top-k 75, temperature 0.8", "trials": 3, "metrics": {"p": 76.94, "pSd": 0.67, "r": 69.26, "rSd": 0.73, "sd": 0.68, "f05": 75.27, "f05Sd": 0.67, "devP": 77.85, "devR": 68.9, "devF1": 73.1, "noAlifP": 62.42, "noAlifPSd": 0.68, "noAlifR": 52.56, "noAlifRSd": 0.51, "noAlifF1": 57.06, "noAlifF1Sd": 0.08, "noAlifF05": 60.16, "noAlifF05Sd": 0.38, "noPunctP": 86.52, "noPunctPSd": 0.5, "noPunctR": 82.9, "noPunctRSd": 0.17, "noPunctF1": 84.67, "noPunctF1Sd": 0.25, "noPunctF05": 85.77, "noPunctF05Sd": 0.39, "neitherP": 79.44, "neitherPSd": 0.51, "neitherR": 67.4, "neitherRSd": 0.53, "neitherF1": 72.92, "neitherF1Sd": 0.52, "neitherF05": 76.7, "neitherF05Sd": 0.52, "aretaoh": 87.34, "aretaot": 90.84, "aretaoa": 87.35, "aretaow": 83.7, "aretaog": 90.32, "aretaoc": 87.18, "aretaor": 77.1, "aretaod": 73.07, "aretaom": 86.44, "aretami": 75, "aretamt": 62.5, "aretaxc": 88.35, "aretaxf": 76.92, "aretaxg": 89.47, "aretaxn": 88.12, "aretaxt": 2.48, "aretaxm": 1.07, "aretasw": 8.29, "aretasf": 57.14, "aretapc": 74.98, "aretapt": 57.42, "aretapm": 67.08, "aretamg": 64.8, "aretasp": 86.7, "aretamicroAvg": 57.28, "aretamacroAvg": 61.62, "aretaweightedAvg": 76.35}, "link": "https://aclanthology.org/2023.arabicnlp-1.9.pdf#page=6"},
      {"model": "AraT5v2 (QALB fine-tune)", "score": 68.34, "setting": "QALB 10k only", "metrics": {"p": 73, "r": 64.2, "f05": 71.1}, "link": "https://aclanthology.org/2023.arabicnlp-1.9.pdf#page=6"},
      {"model": "AraT5v2 (QALB fine-tune)", "score": 68.3, "setting": "QALB 10k then original training set", "metrics": {"p": 72.3, "r": 64.8, "f05": 70.6}, "link": "https://aclanthology.org/2023.arabicnlp-1.9.pdf#page=6"},
      {"model": "AraT5v2 (QALB fine-tune)", "score": 36.8, "setting": "QALB 10k then reverseGPT", "metrics": {"p": 59.2, "r": 26.7, "f05": 47.6}, "link": "https://aclanthology.org/2023.arabicnlp-1.9.pdf#page=6"},
      {"model": "AraT5v2 (QALB fine-tune)", "score": 38.5, "setting": "QALB 10k then reverseGold", "metrics": {"p": 59.5, "r": 28.5, "f05": 48.9}, "link": "https://aclanthology.org/2023.arabicnlp-1.9.pdf#page=6"},
    ];
    return checked(rows, 66);
  },
};
export default board;
