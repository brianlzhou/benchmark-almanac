// UD Latin LLCT. Kupari et al. (2024), Tables 3 and 8 and the authors’ results file. Gamba and Zeman (2023), Tables 3–5 and 7–9.
// Labeled attachment F1 on the morphologically harmonized Latin LLCT test set. Settings identify each study and the training treebanks where the authors specify them. The scores include transfer from other Latin treebanks.
// The source digest guards the reviewed values. Recheck the table if it changes.
import { createHash } from 'node:crypto';
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchBytes } from '../lib/util.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';

const feed = 'https://aclanthology.org/2024.nlp4dh-1.21.pdf';
const digest = '9612efb26c8cdf8a1bc4e5f74f430ba9406e227c2467101ff6e21e82d680ece5';
const board: Leaderboard = {
  benchmark: 'ud-latin-llct',
  static: 'paper',
  url: 'https://aclanthology.org/2024.nlp4dh-1.21/',
  feed,
  terms: "The ACL Anthology hosts the paper. See https://aclanthology.org/faq/copyright/ for rights and attribution.",
  headline: "Labeled attachment F1 on the morphologically harmonized Latin LLCT test set. Settings identify each study and the training treebanks where the authors specify them. The scores include transfer from other Latin treebanks.",
  stats: {
    "tokenF1": {"name": "Tokenization F1", "unit": "%", "better": "higher"},
    "upos": {"name": "Universal part of speech F1", "unit": "%", "better": "higher"},
    "ufeats": {"name": "Morphological features F1", "unit": "%", "better": "higher"},
    "lemmas": {"name": "Lemma F1", "unit": "%", "better": "higher"},
    "uas": {"name": "Unlabeled attachment F1", "unit": "%", "better": "higher"},
    "morphAccuracy": {"name": "Morphological feature accuracy", "unit": "%", "better": "higher"},
    "mlas": {"name": "Morphology-aware labeled attachment F1", "unit": "%", "better": "higher"},
  },
  async fetch() {
    const source = await fetchBytes(feed);
    if (createHash('sha256').update(new Uint8Array(source)).digest('hex') !== digest) {
      throw new Error('The source changed. Review the cited table before updating the scores.');
    }
    if (createHash('sha256').update(new Uint8Array(await fetchBytes('https://raw.githubusercontent.com/HannaKoo/Latin-Parsing/b579cbfd81deef669c9f192b28adbb55a5b03697/Results/Evaluation_metrics/eval_table.tsv'))).digest('hex') !== '78a0c600f54da6425719819ade7a985d2d3a4b0960cbb40a3f0ff3d5e79336f2') {
      throw new Error('The supplementary source changed. Review the cited table before updating the scores.');
    }
    if (createHash('sha256').update(new Uint8Array(await fetchBytes('https://aclanthology.org/2023.alp-1.7.pdf'))).digest('hex') !== '120fc4aa8bb17983c128dbce148e5684f95f22c08f5d198801b58c1a852f8f3f') {
      throw new Error('The supplementary source changed. Review the cited table before updating the scores.');
    }
    const rows: LeaderboardRow[] = [
      {"model": "Stanza", "score": 94.83, "setting": "Kupari et al. · LLCT", "metrics": {"tokenF1": 100, "upos": 99.61, "ufeats": 96.95, "lemmas": 98.07, "uas": 95.85}, "link": "https://aclanthology.org/2024.nlp4dh-1.21.pdf#page=6"},
      {"model": "Trankit", "score": 95.37, "setting": "Kupari et al. · LLCT", "metrics": {"tokenF1": 99.99, "upos": 99.66, "ufeats": 97.36, "lemmas": 96.5, "uas": 96.15}, "link": "https://aclanthology.org/2024.nlp4dh-1.21.pdf#page=6"},
      {"model": "Trankit", "score": 95.51, "setting": "Kupari et al. · Late and Medieval", "metrics": {"tokenF1": 99.99, "upos": 99.66, "ufeats": 97.18, "lemmas": 96.69, "uas": 96.46}, "link": "https://aclanthology.org/2024.nlp4dh-1.21.pdf#page=6"},
      {"model": "Stanza", "score": 93.28, "setting": "Kupari et al. · MM_Stanza-Mega_llct_output", "link": "https://github.com/HannaKoo/Latin-Parsing/blob/b579cbfd81deef669c9f192b28adbb55a5b03697/Results/Evaluation_metrics/eval_table.tsv#L8", "metrics": {"tokenF1": 100, "upos": 98.91, "ufeats": 93.22, "lemmas": 97.65, "uas": 94.73}},
      {"model": "Trankit", "score": 59.95, "setting": "Kupari et al. · MM_Trankit-Lame_llct_slurm", "link": "https://github.com/HannaKoo/Latin-Parsing/blob/b579cbfd81deef669c9f192b28adbb55a5b03697/Results/Evaluation_metrics/eval_table.tsv#L33", "metrics": {"tokenF1": 99.79, "upos": 91.6, "ufeats": 71.98, "lemmas": 70.62, "uas": 68.14}},
      {"model": "Trankit", "score": 95.23, "setting": "Kupari et al. · MM_Trankit-Mega_llct_nolinebreaks", "link": "https://github.com/HannaKoo/Latin-Parsing/blob/b579cbfd81deef669c9f192b28adbb55a5b03697/Results/Evaluation_metrics/eval_table.tsv#L43", "metrics": {"tokenF1": 100, "upos": 99.63, "ufeats": 97.15, "lemmas": 96.57, "uas": 96.18}},
      {"model": "UDPipe 1.2", "score": 34.76, "setting": "Gamba and Zeman · ITTB", "metrics": {"uas": 44.55, "morphAccuracy": 60.39, "mlas": 13.14}, "link": "https://aclanthology.org/2023.alp-1.7.pdf#page=6"},
      {"model": "UDPipe 1.2", "score": 91.57, "setting": "Gamba and Zeman · LLCT", "metrics": {"uas": 92.72, "morphAccuracy": 95.86, "mlas": 85.5}, "link": "https://aclanthology.org/2023.alp-1.7.pdf#page=6"},
      {"model": "UDPipe 1.2", "score": 32.12, "setting": "Gamba and Zeman · Perseus", "metrics": {"uas": 41, "morphAccuracy": 60.36, "mlas": 11.38}, "link": "https://aclanthology.org/2023.alp-1.7.pdf#page=6"},
      {"model": "UDPipe 1.2", "score": 36.55, "setting": "Gamba and Zeman · PROIEL", "metrics": {"uas": 48.25, "morphAccuracy": 67.45, "mlas": 17.04}, "link": "https://aclanthology.org/2023.alp-1.7.pdf#page=6"},
      {"model": "UDPipe 1.2", "score": 32.69, "setting": "Gamba and Zeman · UDante", "metrics": {"uas": 42.44, "morphAccuracy": 58.68, "mlas": 8.93}, "link": "https://aclanthology.org/2023.alp-1.7.pdf#page=6"},
      {"model": "Stanza", "score": 42.18, "setting": "Gamba and Zeman · ITTB", "metrics": {"uas": 54.5, "morphAccuracy": 63.95, "mlas": 17.67}, "link": "https://aclanthology.org/2023.alp-1.7.pdf#page=7"},
      {"model": "Stanza", "score": 94.91, "setting": "Gamba and Zeman · LLCT", "metrics": {"uas": 96.08, "morphAccuracy": 96.81, "mlas": 90.04}, "link": "https://aclanthology.org/2023.alp-1.7.pdf#page=7"},
      {"model": "Stanza", "score": 38.1, "setting": "Gamba and Zeman · Perseus", "metrics": {"uas": 48.5, "morphAccuracy": 65.33, "mlas": 16.63}, "link": "https://aclanthology.org/2023.alp-1.7.pdf#page=7"},
      {"model": "Stanza", "score": 42.48, "setting": "Gamba and Zeman · PROIEL", "metrics": {"uas": 56.08, "morphAccuracy": 71.87, "mlas": 24.25}, "link": "https://aclanthology.org/2023.alp-1.7.pdf#page=7"},
      {"model": "Stanza", "score": 42.43, "setting": "Gamba and Zeman · UDante", "metrics": {"uas": 54.97, "morphAccuracy": 63.47, "mlas": 18.02}, "link": "https://aclanthology.org/2023.alp-1.7.pdf#page=7"},
    ];
    return checked(rows, 16);
  },
};
export default board;
