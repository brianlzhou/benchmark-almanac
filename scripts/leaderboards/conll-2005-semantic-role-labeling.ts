// CoNLL 2005 Semantic Role Labeling. Tables 4 and 6 and He et al. Table 1.
// The score is labeled semantic role F1 on the combined Wall Street Journal and Brown test corpora.
// The source digest guards the reviewed values. Recheck the table if it changes.
import { createHash } from 'node:crypto';
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchBytes } from '../lib/util.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';

const feed = 'https://aclanthology.org/W05-0620.pdf';
const digest = '1b6fb2ab8d5f9708965070904a73547a68c3df030b9f67fb0f1e692a96a2a744';
const board: Leaderboard = {
  benchmark: 'conll-2005-semantic-role-labeling',
  static: 'paper',
  url: 'https://aclanthology.org/W05-0620/',
  feed,
  terms: "The ACL Anthology hosts the paper. See https://aclanthology.org/faq/copyright/ for rights and attribution.",
  headline: "The score is labeled semantic role F1 on the combined Wall Street Journal and Brown test corpora.",
  parts: {
    "wsj": {"name": "Wall Street Journal", "unit": "%", "better": "higher"},
    "brown": {"name": "Brown", "unit": "%", "better": "higher"},
  },
  stats: {
    "devP": {"name": "Development precision", "unit": "%", "better": "higher"},
    "devR": {"name": "Development recall", "unit": "%", "better": "higher"},
    "devF": {"name": "Development F1", "unit": "%", "better": "higher"},
    "wsjP": {"name": "Wall Street Journal precision", "unit": "%", "better": "higher"},
    "wsjR": {"name": "Wall Street Journal recall", "unit": "%", "better": "higher"},
    "brownP": {"name": "Brown precision", "unit": "%", "better": "higher"},
    "brownR": {"name": "Brown recall", "unit": "%", "better": "higher"},
    "precision": {"name": "Test precision", "unit": "%", "better": "higher"},
    "recall": {"name": "Test recall", "unit": "%", "better": "higher"},
    "devComp": {"name": "Development complete predicates", "unit": "%", "better": "higher"},
    "wsjComp": {"name": "Wall Street Journal complete predicates", "unit": "%", "better": "higher"},
    "brownComp": {"name": "Brown complete predicates", "unit": "%", "better": "higher"},
  },
  async fetch() {
    const source = await fetchBytes(feed);
    if (createHash('sha256').update(new Uint8Array(source)).digest('hex') !== digest) {
      throw new Error('The source changed. Review the cited table before updating the scores.');
    }
    if (createHash('sha256').update(new Uint8Array(await fetchBytes('https://aclanthology.org/P17-1044.pdf'))).digest('hex') !== 'c9d65180fad6a87cae8a7babad985030f2b3d59da8cc797610247f19df6d61ed') {
      throw new Error('The supplementary source changed. Review the cited table before updating the scores.');
    }
    const rows: LeaderboardRow[] = [
      {"model": "SNoW", "score": 77.92, "setting": "punyakanok, n-cha,col, ac-ILP", "submitter": "punyakanok", "metrics": {"devP": 80.05, "devR": 74.83, "devF": 77.35, "wsjP": 82.28, "wsjR": 76.78, "wsj": 79.44, "brownP": 73.38, "brownR": 62.93, "brown": 67.75, "precision": 81.18, "recall": 74.92}, "link": "https://aclanthology.org/W05-0620.pdf#page=11"},
      {"model": "ME", "score": 77.04, "setting": "haghighi, n-cha, re-rank", "submitter": "haghighi", "metrics": {"devP": 77.66, "devR": 75.72, "devF": 76.68, "wsjP": 79.54, "wsjR": 77.39, "wsj": 78.45, "brownP": 70.24, "brownR": 65.37, "brown": 67.71, "precision": 78.34, "recall": 75.78}, "link": "https://aclanthology.org/W05-0620.pdf#page=11"},
      {"model": "AB", "score": 76.59, "setting": "marquez, cha,upc, s-join", "submitter": "marquez", "metrics": {"devP": 78.39, "devR": 75.53, "devF": 76.93, "wsjP": 79.55, "wsjR": 76.45, "wsj": 77.97, "brownP": 70.79, "brownR": 64.35, "brown": 67.42, "precision": 78.44, "recall": 74.83}, "link": "https://aclanthology.org/W05-0620.pdf#page=11"},
      {"model": "SVM", "score": 76.03, "setting": "pradhan, cha,col/chunk, stack", "submitter": "pradhan", "metrics": {"devP": 80.9, "devR": 75.38, "devF": 78.04, "wsjP": 81.97, "wsjR": 73.27, "wsj": 77.37, "brownP": 73.73, "brownR": 61.51, "brown": 67.07, "precision": 80.93, "recall": 71.69}, "link": "https://aclanthology.org/W05-0620.pdf#page=11"},
      {"model": "AB", "score": 75.04, "setting": "surdeanu, cha", "submitter": "surdeanu", "metrics": {"devP": 79.14, "devR": 71.57, "devF": 75.17, "wsjP": 80.32, "wsjR": 72.95, "wsj": 76.46, "brownP": 72.41, "brownR": 59.67, "brown": 65.42, "precision": 79.35, "recall": 71.17}, "link": "https://aclanthology.org/W05-0620.pdf#page=11"},
      {"model": "ME + SVM", "score": 74.97, "setting": "tsai, cha, ac-ILP", "submitter": "tsai", "models": ["ME", "SVM"], "metrics": {"devP": 81.13, "devR": 72.42, "devF": 76.53, "wsjP": 82.77, "wsjR": 70.9, "wsj": 76.38, "brownP": 73.21, "brownR": 59.49, "brown": 65.64, "precision": 81.55, "recall": 69.37}, "link": "https://aclanthology.org/W05-0620.pdf#page=11"},
      {"model": "ME", "score": 74.97, "setting": "che, cha", "submitter": "che", "metrics": {"devP": 79.65, "devR": 71.34, "devF": 75.27, "wsjP": 80.48, "wsjR": 72.79, "wsj": 76.44, "brownP": 71.13, "brownR": 59.99, "brown": 65.09, "precision": 79.3, "recall": 71.08}, "link": "https://aclanthology.org/W05-0620.pdf#page=11"},
      {"model": "SVM", "score": 74.31, "setting": "moschitti, cha", "submitter": "moschitti", "metrics": {"devP": 74.95, "devR": 73.1, "devF": 74.01, "wsjP": 76.55, "wsjR": 75.24, "wsj": 75.89, "brownP": 65.92, "brownR": 61.83, "brown": 63.81, "precision": 75.19, "recall": 73.45}, "link": "https://aclanthology.org/W05-0620.pdf#page=11"},
      {"model": "ME + SVM + TBL", "score": 74, "setting": "tjongkimsang, cha, s-join", "submitter": "tjongkimsang", "models": ["ME", "SVM", "TBL"], "metrics": {"devP": 76.79, "devR": 70.01, "devF": 73.24, "wsjP": 79.03, "wsjR": 72.03, "wsj": 75.37, "brownP": 70.45, "brownR": 60.13, "brown": 64.88, "precision": 77.94, "recall": 70.44}, "link": "https://aclanthology.org/W05-0620.pdf#page=11"},
      {"model": "ME", "score": 73.61, "setting": "yi, cha,AN,AM, ac-join", "submitter": "yi", "metrics": {"devP": 75.7, "devR": 69.99, "devF": 72.73, "wsjP": 77.51, "wsjR": 72.97, "wsj": 75.17, "brownP": 67.88, "brownR": 59.03, "brown": 63.14, "precision": 76.31, "recall": 71.1}, "link": "https://aclanthology.org/W05-0620.pdf#page=11"},
      {"model": "SVM", "score": 73.09, "setting": "ozgencil, cha", "submitter": "ozgencil", "metrics": {"devP": 73.57, "devR": 71.87, "devF": 72.71, "wsjP": 74.66, "wsjR": 74.21, "wsj": 74.44, "brownP": 65.52, "brownR": 62.93, "brown": 64.2, "precision": 73.48, "recall": 72.7}, "link": "https://aclanthology.org/W05-0620.pdf#page=11"},
      {"model": "RVM", "score": 72.79, "setting": "johansson, cha", "submitter": "johansson", "metrics": {"devP": 73.4, "devR": 70.85, "devF": 72.1, "wsjP": 75.46, "wsjR": 73.18, "wsj": 74.3, "brownP": 65.17, "brownR": 60.59, "brown": 62.79, "precision": 74.13, "recall": 71.5}, "link": "https://aclanthology.org/W05-0620.pdf#page=11"},
      {"model": "T-CRF", "score": 71.86, "setting": "cohn, col", "submitter": "cohn", "metrics": {"devP": 73.51, "devR": 68.98, "devF": 71.17, "wsjP": 75.81, "wsjR": 70.58, "wsj": 73.1, "brownP": 67.63, "brownR": 60.08, "brown": 63.63, "precision": 74.76, "recall": 69.17}, "link": "https://aclanthology.org/W05-0620.pdf#page=11"},
      {"model": "ME", "score": 71.31, "setting": "park, cha", "submitter": "park", "metrics": {"devP": 72.68, "devR": 69.16, "devF": 70.87, "wsjP": 74.69, "wsjR": 70.78, "wsj": 72.68, "brownP": 64.58, "brownR": 60.31, "brown": 62.38, "precision": 73.35, "recall": 69.37}, "link": "https://aclanthology.org/W05-0620.pdf#page=11"},
      {"model": "SVM", "score": 69.43, "setting": "mitsumori, chunk", "submitter": "mitsumori", "metrics": {"devP": 71.68, "devR": 64.93, "devF": 68.14, "wsjP": 74.15, "wsjR": 68.25, "wsj": 71.08, "brownP": 63.24, "brownR": 54.2, "brown": 58.37, "precision": 72.77, "recall": 66.37}, "link": "https://aclanthology.org/W05-0620.pdf#page=11"},
      {"model": "ME", "score": 68.17, "setting": "venkatapathy, col", "submitter": "venkatapathy", "metrics": {"devP": 71.88, "devR": 64.76, "devF": 68.14, "wsjP": 73.76, "wsjR": 65.52, "wsj": 69.4, "brownP": 65.25, "brownR": 55.72, "brown": 60.11, "precision": 72.66, "recall": 64.21}, "link": "https://aclanthology.org/W05-0620.pdf#page=11"},
      {"model": "DT", "score": 68.13, "setting": "ponzetto, col", "submitter": "ponzetto", "metrics": {"devP": 71.82, "devR": 61.6, "devF": 66.32, "wsjP": 75.05, "wsjR": 64.81, "wsj": 69.56, "brownP": 66.69, "brownR": 52.14, "brown": 58.52, "precision": 74.02, "recall": 63.12}, "link": "https://aclanthology.org/W05-0620.pdf#page=11"},
      {"model": "CPM", "score": 66.72, "setting": "lin, cha", "submitter": "lin", "metrics": {"devP": 70.11, "devR": 61.96, "devF": 65.78, "wsjP": 71.49, "wsjR": 64.67, "wsj": 67.91, "brownP": 65.75, "brownR": 52.82, "brown": 58.58, "precision": 70.8, "recall": 63.09}, "link": "https://aclanthology.org/W05-0620.pdf#page=11"},
      {"model": "ME", "score": 65.68, "setting": "sutton, n-bikel, re-rank", "submitter": "sutton", "metrics": {"devP": 64.43, "devR": 63.11, "devF": 63.76, "wsjP": 68.57, "wsjR": 64.99, "wsj": 66.73, "brownP": 62.91, "brownR": 54.85, "brown": 58.6, "precision": 67.86, "recall": 63.63}, "link": "https://aclanthology.org/W05-0620.pdf#page=11"},
      {"model": "He et al. 8-layer BiLSTM ensemble", "score": 83.2, "setting": "Gold predicates, five-model product of experts", "metrics": {"devP": 83.1, "devR": 82.4, "devF": 82.7, "devComp": 64.1, "wsjP": 85, "wsjR": 84.3, "wsj": 84.6, "wsjComp": 66.5, "brownP": 74.9, "brownR": 72.4, "brown": 73.6, "brownComp": 46.5}, "link": "https://aclanthology.org/P17-1044.pdf#page=4"},
      {"model": "He et al. 8-layer BiLSTM", "score": 81.6, "setting": "Gold predicates", "metrics": {"devP": 81.6, "devR": 81.6, "devF": 81.6, "devComp": 62.3, "wsjP": 83.1, "wsjR": 83, "wsj": 83.1, "wsjComp": 64.3, "brownP": 72.9, "brownR": 71.4, "brown": 72.1, "brownComp": 44.8}, "link": "https://aclanthology.org/P17-1044.pdf#page=4"},
      {"model": "Zhou and Xu recurrent SRL", "score": 81.1, "setting": "Gold predicates", "metrics": {"devP": 79.7, "devR": 79.4, "devF": 79.6, "wsjP": 82.9, "wsjR": 82.8, "wsj": 82.8, "brownP": 70.7, "brownR": 68.2, "brown": 69.4}, "link": "https://aclanthology.org/P17-1044.pdf#page=4"},
    ];
    return checked(rows, 22);
  },
};
export default board;
