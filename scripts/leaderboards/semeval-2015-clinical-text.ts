// SemEval 2015 Task 14 Analysis of Clinical Text. Figures 1 to 3, the 2015 system reports and the published GatorTronGPT comparison in Table 2.
// The score is strict F1 for joint disorder identification and normalization on 100 unseen notes. Both the span and the code must match. Separate attribute scores appear for submissions the system reports identify.
// The source digest guards the reviewed values. Recheck the table if it changes.
import { createHash } from 'node:crypto';
import { pausedBoard } from '../../src/lib/source-pauses.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchBytes } from '../lib/util.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';

const feed = 'https://aclanthology.org/S15-2051.pdf';
const digest = '302fa1d448e7969365bef5cfc71cb3e0eba2296e7884a6f97e818660faa0d629';
const board: Leaderboard = {
  benchmark: 'semeval-2015-clinical-text',
  static: 'paper',
  url: 'https://aclanthology.org/S15-2051/',
  feed,
  terms: "The ACL Anthology hosts the paper. See https://aclanthology.org/faq/copyright/ for rights and attribution.",
  headline: "The score is strict F1 for joint disorder identification and normalization on 100 unseen notes. Both the span and the code must match. Separate attribute scores appear for submissions the system reports identify.",
  parts: {
    "goldBL": {"name": "Body location", "unit": "score", "better": "higher", "group": "Gold spans, attribute accuracy"},
    "goldCUI": {"name": "Disorder code", "unit": "score", "better": "higher", "group": "Gold spans, attribute accuracy"},
    "goldCND": {"name": "Conditional", "unit": "score", "better": "higher", "group": "Gold spans, attribute accuracy"},
    "goldCOU": {"name": "Course", "unit": "score", "better": "higher", "group": "Gold spans, attribute accuracy"},
    "goldGEN": {"name": "Generic", "unit": "score", "better": "higher", "group": "Gold spans, attribute accuracy"},
    "goldNEG": {"name": "Negation", "unit": "score", "better": "higher", "group": "Gold spans, attribute accuracy"},
    "goldSEV": {"name": "Severity", "unit": "score", "better": "higher", "group": "Gold spans, attribute accuracy"},
    "goldSUB": {"name": "Subject", "unit": "score", "better": "higher", "group": "Gold spans, attribute accuracy"},
    "goldUNC": {"name": "Uncertainty", "unit": "score", "better": "higher", "group": "Gold spans, attribute accuracy"},
    "autoBL": {"name": "Body location", "unit": "score", "better": "higher", "group": "Predicted spans, attribute accuracy"},
    "autoCUI": {"name": "Disorder code", "unit": "score", "better": "higher", "group": "Predicted spans, attribute accuracy"},
    "autoCND": {"name": "Conditional", "unit": "score", "better": "higher", "group": "Predicted spans, attribute accuracy"},
    "autoCOU": {"name": "Course", "unit": "score", "better": "higher", "group": "Predicted spans, attribute accuracy"},
    "autoGEN": {"name": "Generic", "unit": "score", "better": "higher", "group": "Predicted spans, attribute accuracy"},
    "autoNEG": {"name": "Negation", "unit": "score", "better": "higher", "group": "Predicted spans, attribute accuracy"},
    "autoSEV": {"name": "Severity", "unit": "score", "better": "higher", "group": "Predicted spans, attribute accuracy"},
    "autoSUB": {"name": "Subject", "unit": "score", "better": "higher", "group": "Predicted spans, attribute accuracy"},
    "autoUNC": {"name": "Uncertainty", "unit": "score", "better": "higher", "group": "Predicted spans, attribute accuracy"},
  },
  stats: {
    "p": {"name": "Strict precision", "unit": "score", "better": "higher"},
    "r": {"name": "Strict recall", "unit": "score", "better": "higher"},
    "rp": {"name": "Relaxed precision", "unit": "score", "better": "higher"},
    "rr": {"name": "Relaxed recall", "unit": "score", "better": "higher"},
    "rf": {"name": "Relaxed F1", "unit": "score", "better": "higher"},
    "goldF": {"name": "Gold spans, span F1", "unit": "score", "better": "higher"},
    "goldA": {"name": "Gold spans, accuracy", "unit": "score", "better": "higher"},
    "goldFA": {"name": "Gold spans, F1 × accuracy", "unit": "score", "better": "higher"},
    "goldWA": {"name": "Gold spans, weighted accuracy", "unit": "score", "better": "higher"},
    "goldFWA": {"name": "Gold spans, F1 × weighted accuracy", "unit": "score", "better": "higher"},
    "autoF": {"name": "Predicted spans, span F1", "unit": "score", "better": "higher"},
    "autoA": {"name": "Predicted spans, accuracy", "unit": "score", "better": "higher"},
    "autoFA": {"name": "Predicted spans, F1 × accuracy", "unit": "score", "better": "higher"},
    "autoWA": {"name": "Predicted spans, weighted accuracy", "unit": "score", "better": "higher"},
    "autoFWA": {"name": "Predicted spans, F1 × weighted accuracy", "unit": "score", "better": "higher"},
  },
  async fetch() {
    if (pausedBoard(board)) throw new Error('Automated reads paused pending permission');
    const source = await fetchBytes(feed);
    if (createHash('sha256').update(new Uint8Array(source)).digest('hex') !== digest) {
      throw new Error('The source changed. Review the cited table before updating the scores.');
    }
    // Ignore changing page furniture. Verify the full text of Table 2's SemEval block.
    const article = new TextDecoder().decode(await fetchBytes('https://pmc.ncbi.nlm.nih.gov/articles/PMC11339507/'));
    const tables = Array.from(article.matchAll(/<table\b[^>]*>[\s\S]*?<\/table>/gi), match =>
      match[0].replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim());
    const results = tables.filter(table => table.includes('SemEval-2015 task 14'));
    if (results.length !== 1 || createHash('sha256').update(results[0]).digest('hex') !== '3aac358cf4737a70a0373e8a276cc68e40d5721d2d273f29131862ea8f0dd139') {
      throw new Error('The published GatorTronGPT comparison changed. Review Table 2.');
    }
    const rows: LeaderboardRow[] = [
      {"model": "ezDI", "score": 0.757, "setting": "Official run 1, Supervised pipeline", "submitter": "ezDI", "metrics": {"p": 0.783, "r": 0.732, "rp": 0.815, "rr": 0.761, "rf": 0.787, "goldF": 1.0, "goldA": 0.934, "goldFA": 0.934, "goldWA": 0.88, "goldFWA": 0.88, "goldBL": 0.812, "goldCUI": 0.918, "goldCND": 0.695, "goldCOU": 0.887, "goldGEN": 0.887, "goldNEG": 0.916, "goldSEV": 0.803, "goldSUB": 0.96, "goldUNC": 0.854, "autoF": 0.915, "autoA": 0.935, "autoFA": 0.856, "autoWA": 0.868, "autoFWA": 0.795, "autoBL": 0.826, "autoCUI": 0.858, "autoCND": 0.816, "autoCOU": 0.866, "autoGEN": 0.921, "autoNEG": 0.978, "autoSEV": 0.812, "autoSUB": 0.911, "autoUNC": 0.857}, "link": "https://aclanthology.org/S15-2051.pdf#page=5"},
      {"model": "ULisboa", "score": 0.74, "setting": "Official run 3, CRF, train and development", "submitter": "ULisboa", "metrics": {"p": 0.779, "r": 0.705, "rp": 0.806, "rr": 0.729, "rf": 0.765}, "link": "https://aclanthology.org/S15-2051.pdf#page=5"},
      {"model": "UTH-CCB", "score": 0.735, "setting": "Official run 3, ensembleML", "submitter": "UTH-CCB", "metrics": {"p": 0.778, "r": 0.696, "rp": 0.797, "rr": 0.714, "rf": 0.753}, "link": "https://aclanthology.org/S15-2051.pdf#page=5"},
      {"model": "UWM", "score": 0.734, "setting": "Official run 2, Mention extraction and normalization", "submitter": "UWM", "metrics": {"p": 0.773, "r": 0.699, "rp": 0.809, "rr": 0.731, "rf": 0.768, "goldF": 1.0, "goldA": 0.859, "goldFA": 0.859, "goldWA": 0.818, "goldFWA": 0.818, "goldBL": 0.531, "goldCUI": 0.911, "goldCND": 0.838, "goldCOU": 0.802, "goldGEN": 0.836, "goldNEG": 0.924, "goldSEV": 0.895, "goldSUB": 0.933, "goldUNC": 0.831, "autoF": 0.893, "autoA": 0.852, "autoFA": 0.761, "autoWA": 0.798, "autoFWA": 0.713, "autoBL": 0.532, "autoCUI": 0.858, "autoCND": 0.839, "autoCOU": 0.794, "autoGEN": 0.845, "autoNEG": 0.932, "autoSEV": 0.907, "autoSUB": 0.929, "autoUNC": 0.838}, "link": "https://aclanthology.org/S15-2051.pdf#page=5"},
      {"model": "UTH-CCB", "score": 0.73, "setting": "Official runs 1 and 2, ensembleMV", "submitter": "UTH-CCB", "metrics": {"p": 0.748, "r": 0.713, "rp": 0.777, "rr": 0.741, "rf": 0.759}, "link": "https://aclanthology.org/S15-2051.pdf#page=5"},
      {"model": "MINERAL", "score": 0.727, "setting": "Official run 1, Medical information extraction and linking", "submitter": "TAKELAB", "metrics": {"p": 0.761, "r": 0.696, "rp": 0.794, "rr": 0.727, "rf": 0.759}, "link": "https://aclanthology.org/S15-2051.pdf#page=5"},
      {"model": "ULisboa", "score": 0.713, "setting": "Official run 2, CRF, no domain lexicon features", "submitter": "ULisboa", "metrics": {"p": 0.749, "r": 0.681, "rp": 0.78, "rr": 0.709, "rf": 0.743}, "link": "https://aclanthology.org/S15-2051.pdf#page=5"},
      {"model": "Bioinformatics-UA", "score": 0.712, "setting": "Official run 2, Training lookup", "submitter": "Bioinformatics-UA", "metrics": {"p": 0.69, "r": 0.736, "rp": 0.719, "rr": 0.766, "rf": 0.742}, "link": "https://aclanthology.org/S15-2051.pdf#page=5"},
      {"model": "Bioinformatics-UA", "score": 0.712, "setting": "Official run 3, Training lookup, discharge training only", "submitter": "Bioinformatics-UA", "metrics": {"p": 0.691, "r": 0.735, "rp": 0.72, "rr": 0.765, "rf": 0.742}, "link": "https://aclanthology.org/S15-2051.pdf#page=5"},
      {"model": "ULisboa", "score": 0.71, "setting": "Official run 1, CRF, train", "submitter": "ULisboa", "metrics": {"p": 0.748, "r": 0.676, "rp": 0.782, "rr": 0.706, "rf": 0.742}, "link": "https://aclanthology.org/S15-2051.pdf#page=5"},
      {"model": "CUAB2", "score": 0.708, "setting": "Official run 2, UMLS terminology service fallback", "submitter": "CUAB", "metrics": {"p": 0.735, "r": 0.683, "rp": 0.762, "rr": 0.708, "rf": 0.734, "autoF": 0.905, "autoA": 0.908, "autoFA": 0.822, "autoWA": 0.785, "autoFWA": 0.71, "autoBL": 0.655, "autoCUI": 0.81, "autoCND": 0.66, "autoCOU": 0.774, "autoGEN": 0.885, "autoNEG": 0.85, "autoSEV": 0.86, "autoSUB": 0.846, "autoUNC": 0.749}, "link": "https://aclanthology.org/S15-2051.pdf#page=5"},
      {"model": "Bioinformatics-UA", "score": 0.702, "setting": "Official run 1, No training lookup", "submitter": "Bioinformatics-UA", "metrics": {"p": 0.669, "r": 0.738, "rp": 0.698, "rr": 0.769, "rf": 0.732}, "link": "https://aclanthology.org/S15-2051.pdf#page=5"},
      {"model": "IHS-RD-Belarus", "score": 0.69, "setting": "Official run 2, Disorder detection and concept ranking", "submitter": "IHS-RD-Belarus", "metrics": {"p": 0.722, "r": 0.662, "rp": 0.746, "rr": 0.684, "rf": 0.714}, "link": "https://aclanthology.org/S15-2051.pdf#page=5"},
      {"model": "TeamHCMUS", "score": 0.656, "setting": "Official runs 1, 2 and 3, Submitted pipeline", "submitter": "TeamHCMUS", "metrics": {"p": 0.68, "r": 0.633, "rp": 0.711, "rr": 0.662, "rf": 0.685, "goldF": 1.0, "goldA": 0.195, "goldFA": 0.195, "goldWA": 0.576, "goldFWA": 0.576, "goldBL": 0.614, "goldCUI": 0.804, "goldCND": 0.292, "goldCOU": 0.345, "goldGEN": 0.076, "goldNEG": 0.426, "goldSEV": 0.31, "goldSUB": 0.173, "goldUNC": 0.311, "autoF": 0.855, "autoA": 0.884, "autoFA": 0.756, "autoWA": 0.784, "autoFWA": 0.671, "autoBL": 0.603, "autoCUI": 0.801, "autoCND": 0.725, "autoCOU": 0.851, "autoGEN": 0.904, "autoNEG": 0.935, "autoSEV": 0.843, "autoSUB": 0.931, "autoUNC": 0.802}, "link": "https://aclanthology.org/S15-2051.pdf#page=5"},
      {"model": "CUAB1", "score": 0.636, "setting": "Official run 1, YTEX fallback", "submitter": "CUAB", "metrics": {"p": 0.718, "r": 0.572, "rp": 0.742, "rr": 0.591, "rf": 0.658, "autoF": 0.839, "autoA": 0.873, "autoFA": 0.732, "autoWA": 0.669, "autoFWA": 0.561, "autoBL": 0.523, "autoCUI": 0.784, "autoCND": 0.49, "autoCOU": 0.564, "autoGEN": 0.855, "autoNEG": 0.543, "autoSEV": 0.522, "autoSUB": 0.736, "autoUNC": 0.539}, "link": "https://aclanthology.org/S15-2051.pdf#page=5"},
      {"model": "LIST-LUX", "score": 0.613, "setting": "Official run 3, Feature set 2, threshold 0.8", "submitter": "LIST-LUX", "metrics": {"p": 0.649, "r": 0.58, "rp": 0.675, "rr": 0.603, "rf": 0.637}, "link": "https://aclanthology.org/S15-2051.pdf#page=5"},
      {"model": "LIST-LUX", "score": 0.612, "setting": "Official run 2, Feature set 1, threshold 0.83", "submitter": "LIST-LUX", "metrics": {"p": 0.648, "r": 0.579, "rp": 0.674, "rr": 0.602, "rf": 0.636}, "link": "https://aclanthology.org/S15-2051.pdf#page=5"},
      {"model": "LIST-LUX", "score": 0.611, "setting": "Official run 1, Feature set 1, threshold 0.8", "submitter": "LIST-LUX", "metrics": {"p": 0.649, "r": 0.577, "rp": 0.677, "rr": 0.602, "rf": 0.637}, "link": "https://aclanthology.org/S15-2051.pdf#page=5"},
      {"model": "TMUNSW", "score": 0.338, "setting": "Official run 1, First-order CRF", "submitter": "TMUNSW", "metrics": {"p": 0.328, "r": 0.349, "rp": 0.396, "rr": 0.42, "rf": 0.408}, "link": "https://aclanthology.org/S15-2051.pdf#page=5"},
      {"model": "TMUNSW", "score": 0.33, "setting": "Official run 2, Second-order CRF, disjoint dictionary", "submitter": "TMUNSW", "metrics": {"p": 0.321, "r": 0.34, "rp": 0.387, "rr": 0.41, "rf": 0.398}, "link": "https://aclanthology.org/S15-2051.pdf#page=5"},
      {"model": "TMUNSW", "score": 0.33, "setting": "Official run 3, First-order CRF, disjoint dictionary and word-sense disambiguation", "submitter": "TMUNSW", "metrics": {"p": 0.321, "r": 0.34, "rp": 0.387, "rr": 0.41, "rf": 0.398}, "link": "https://aclanthology.org/S15-2051.pdf#page=5"},
      {"model": "UtahPOET", "score": 0.305, "setting": "Official runs 2 and 3, Submitted pipeline", "submitter": "UtahPOET", "metrics": {"p": 0.295, "r": 0.315, "rp": 0.352, "rr": 0.376, "rf": 0.364}, "link": "https://aclanthology.org/S15-2051.pdf#page=5"},
      {"model": "UtahPOET", "score": 0.287, "setting": "Official run 1, Submitted pipeline", "submitter": "UtahPOET", "metrics": {"p": 0.27, "r": 0.306, "rp": 0.344, "rr": 0.39, "rf": 0.366}, "link": "https://aclanthology.org/S15-2051.pdf#page=5"},
      {"model": "GatorTronGPT-5B (soft prompt)", "score": 0.782, "setting": "Learned soft prompt, frozen weights", "link": "https://pmc.ncbi.nlm.nih.gov/articles/PMC11339507/#ocae078-T2", "params": 5, "metrics": {"p": 0.81, "r": 0.751, "rp": 0.833, "rr": 0.769, "rf": 0.795}},
      {"model": "GatorTronGPT-20B (soft prompt)", "score": 0.791, "setting": "Learned soft prompt, frozen weights", "link": "https://pmc.ncbi.nlm.nih.gov/articles/PMC11339507/#ocae078-T2", "params": 20, "metrics": {"p": 0.812, "r": 0.772, "rp": 0.839, "rr": 0.785, "rf": 0.813}},
    ];
    return checked(rows, 25);
  },
};
export default board;
