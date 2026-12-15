// SemEval 2014 Task 7 Analysis of Clinical Text. Tables 1, 3 to 7 and the system reports, including ezDI Tables 5 and 6.
// The score is strict accuracy on the 2014 test, the fraction of all gold mentions for which the system found both the exact span and the correct code. Extra predictions do not reduce this score. Recognition F1 appears separately.
// The source digest guards the reviewed values. Recheck the table if it changes.
import { createHash } from 'node:crypto';
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchBytes } from '../lib/util.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';

const feed = 'https://aclanthology.org/S14-2007.pdf';
const digest = '10bf93ea26c941282d6ad55cc463a15c60fd2ff65601e5d30375ae549d2d1be9';
const board: Leaderboard = {
  benchmark: 'semeval-2014-clinical-text',
  static: 'paper',
  url: 'https://aclanthology.org/S14-2007/',
  feed,
  terms: "The ACL Anthology hosts the paper. See https://aclanthology.org/faq/copyright/ for rights and attribution.",
  headline: "The score is strict accuracy on the 2014 test, the fraction of all gold mentions for which the system found both the exact span and the correct code. Extra predictions do not reduce this score. Recognition F1 appears separately.",
  parts: {
    "aF": {"name": "Disorder recognition, strict F1", "unit": "score", "better": "higher"},
  },
  stats: {
    "aP": {"name": "Strict recognition precision", "unit": "score", "better": "higher"},
    "aR": {"name": "Strict recognition recall", "unit": "score", "better": "higher"},
    "aRP": {"name": "Overlap recognition precision", "unit": "score", "better": "higher"},
    "aRR": {"name": "Overlap recognition recall", "unit": "score", "better": "higher"},
    "aRF": {"name": "Overlap recognition F1", "unit": "score", "better": "higher"},
    "relaxed": {"name": "Code accuracy on correctly detected spans", "unit": "score", "better": "higher"},
  },
  async fetch() {
    const source = await fetchBytes(feed);
    if (createHash('sha256').update(new Uint8Array(source)).digest('hex') !== digest) {
      throw new Error('The source changed. Review the cited table before updating the scores.');
    }
    if (createHash('sha256').update(new Uint8Array(await fetchBytes('https://aclanthology.org/S14-2045.pdf'))).digest('hex') !== '2b18bcb35df57917c31dcec7f20c222d78d2ba782eb6320835e476223625d2ac') {
      throw new Error('The supplementary source changed. Review the cited table before updating the scores.');
    }
    const rows: LeaderboardRow[] = [
      {"model": "UTH_CCB", "score": 0.741, "setting": "Official run 2, ensembleDM, train and development", "submitter": "UTH CCB", "metrics": {"aP": 0.68, "aR": 0.849, "aF": 0.755, "aRP": 0.838, "aRR": 0.935, "aRF": 0.884, "relaxed": 0.873}, "link": "https://aclanthology.org/S14-2007.pdf#page=7"},
      {"model": "UTH_CCB", "score": 0.708, "setting": "Official run 1, Ensemble, train and development", "submitter": "UTH CCB", "metrics": {"aP": 0.808, "aR": 0.805, "aF": 0.806, "aRP": 0.916, "aRR": 0.907, "aRF": 0.911, "relaxed": 0.88}, "link": "https://aclanthology.org/S14-2007.pdf#page=7"},
      {"model": "UTH_CCB", "score": 0.694, "setting": "Official run 0, ensembleML, train and development", "submitter": "UTH CCB", "metrics": {"aP": 0.843, "aR": 0.786, "aF": 0.813, "aRP": 0.936, "aRR": 0.866, "aRF": 0.9, "relaxed": 0.883}, "link": "https://aclanthology.org/S14-2007.pdf#page=7"},
      {"model": "UWM", "score": 0.66, "setting": "Official run 0, CRF and learned edit distance, train and development", "submitter": "UWM", "metrics": {"aP": 0.787, "aR": 0.726, "aF": 0.755, "aRP": 0.911, "aRR": 0.856, "aRF": 0.883, "relaxed": 0.909}, "link": "https://aclanthology.org/S14-2007.pdf#page=7"},
      {"model": "RelAgent", "score": 0.639, "setting": "Official run 0, Linguistic pipeline, train and development", "submitter": "RelAgent", "metrics": {"aP": 0.741, "aR": 0.701, "aF": 0.72, "aRP": 0.895, "aRR": 0.84, "aRF": 0.867, "relaxed": 0.912}, "link": "https://aclanthology.org/S14-2007.pdf#page=7"},
      {"model": "UWM", "score": 0.617, "setting": "Official run 0, CRF and learned edit distance, train", "submitter": "UWM", "metrics": {"aP": 0.775, "aR": 0.679, "aF": 0.724, "aRP": 0.909, "aRR": 0.812, "aRF": 0.858, "relaxed": 0.908}, "link": "https://aclanthology.org/S14-2007.pdf#page=7"},
      {"model": "IxaMed", "score": 0.604, "setting": "Official run 0, FreeMed + EM, train and development", "submitter": "IxaMed", "metrics": {"aP": 0.729, "aR": 0.701, "aF": 0.715, "aRP": 0.885, "aRR": 0.808, "aRF": 0.845, "relaxed": 0.862}, "link": "https://aclanthology.org/S14-2007.pdf#page=7"},
      {"model": "UTU", "score": 0.601, "setting": "Official run 1, NERsuite, train and development", "submitter": "UTU", "metrics": {"aP": 0.765, "aR": 0.767, "aF": 0.766, "aRP": 0.886, "aRR": 0.899, "aRF": 0.893, "relaxed": 0.783}, "link": "https://aclanthology.org/S14-2007.pdf#page=7"},
      {"model": "ezDI", "score": 0.599, "setting": "Official run 1, CRF and SVM, train", "submitter": "ezDI", "metrics": {"aP": 0.75, "aR": 0.682, "aF": 0.714, "aRP": 0.915, "aRR": 0.827, "aRF": 0.869, "relaxed": 0.878}, "link": "https://aclanthology.org/S14-2007.pdf#page=7"},
      {"model": "ezDI", "score": 0.592, "setting": "Official run 0, CRF and SVM, train", "submitter": "ezDI", "metrics": {"aP": 0.75, "aR": 0.677, "aF": 0.712, "aRP": 0.914, "aRR": 0.819, "aRF": 0.864, "relaxed": 0.874}, "link": "https://aclanthology.org/S14-2007.pdf#page=7"},
      {"model": "UTU", "score": 0.577, "setting": "Official run 0, NERsuite, positive samples, train", "submitter": "UTU", "metrics": {"aP": 0.773, "aR": 0.724, "aF": 0.748, "aRP": 0.901, "aRR": 0.856, "aRF": 0.878, "relaxed": 0.797}, "link": "https://aclanthology.org/S14-2007.pdf#page=7"},
      {"model": "BioinformaticsUA", "score": 0.531, "setting": "Official run 1, First filter, extra acronyms, train and development", "submitter": "BioinformaticsUA", "metrics": {"aP": 0.6, "aR": 0.621, "aF": 0.61, "aRP": 0.698, "aRR": 0.723, "aRF": 0.71, "relaxed": 0.855}, "link": "https://aclanthology.org/S14-2007.pdf#page=7"},
      {"model": "BioinformaticsUA", "score": 0.527, "setting": "Official run 0, First filter, no extra acronyms, train and development", "submitter": "BioinformaticsUA", "metrics": {"aP": 0.813, "aR": 0.605, "aF": 0.694, "aRP": 0.929, "aRR": 0.693, "aRF": 0.794, "relaxed": 0.87}, "link": "https://aclanthology.org/S14-2007.pdf#page=7"},
      {"model": "TMUNSW", "score": 0.489, "setting": "Official run 0, CRF and MetaMap with YTEX, train and development", "submitter": "TMU", "metrics": {"aP": 0.524, "aR": 0.576, "aF": 0.549, "aRP": 0.914, "aRR": 0.765, "aRF": 0.833, "relaxed": 0.849}, "link": "https://aclanthology.org/S14-2007.pdf#page=7"},
      {"model": "UniPI", "score": 0.467, "setting": "Official run 0, Unipi_run0, train and development", "submitter": "UniPI", "metrics": {"aP": 0.539, "aR": 0.684, "aF": 0.602, "aRP": 0.778, "aRR": 0.885, "aRF": 0.828, "relaxed": 0.683}, "link": "https://aclanthology.org/S14-2007.pdf#page=7"},
      {"model": "BioinformaticsUA", "score": 0.463, "setting": "Official run 2, Second filter, extra acronyms, train and development", "submitter": "BioinformaticsUA", "metrics": {"aP": 0.753, "aR": 0.538, "aF": 0.628, "aRP": 0.865, "aRR": 0.621, "aRF": 0.723, "relaxed": 0.861}, "link": "https://aclanthology.org/S14-2007.pdf#page=7"},
      {"model": "MindLab-UNAL", "score": 0.461, "setting": "Official run 2, Enhanced NER with T-mapper, train", "submitter": "MindLab-UNAL", "metrics": {"aP": 0.561, "aR": 0.534, "aF": 0.547, "aRP": 0.769, "aRR": 0.677, "aRF": 0.72, "relaxed": 0.863}, "link": "https://aclanthology.org/S14-2007.pdf#page=7"},
      {"model": "IxaMed", "score": 0.439, "setting": "Official run 1, FreeMed + EM + GLM, train and development", "submitter": "IxaMed", "metrics": {"aP": 0.681, "aR": 0.786, "aF": 0.73, "aRP": 0.872, "aRR": 0.89, "aRF": 0.881, "relaxed": 0.558}, "link": "https://aclanthology.org/S14-2007.pdf#page=7"},
      {"model": "MindLab-UNAL", "score": 0.435, "setting": "Official run 0, Baseline, train", "submitter": "MindLab-UNAL", "metrics": {"aP": 0.321, "aR": 0.565, "aF": 0.409, "aRP": 0.439, "aRR": 0.725, "aRF": 0.547, "relaxed": 0.771}, "link": "https://aclanthology.org/S14-2007.pdf#page=7"},
      {"model": "UniPI", "score": 0.428, "setting": "Official run 1, Unipi_run1, train and development", "submitter": "UniPI", "metrics": {"aP": 0.659, "aR": 0.612, "aF": 0.635, "aRP": 0.902, "aRR": 0.775, "aRF": 0.834, "relaxed": 0.699}, "link": "https://aclanthology.org/S14-2007.pdf#page=7"},
      {"model": "UniPI", "score": 0.417, "setting": "Official run 2, Unipi_run2, train and development", "submitter": "UniPI", "metrics": {"aP": 0.712, "aR": 0.601, "aF": 0.652, "aRP": 0.897, "aRR": 0.766, "aRF": 0.826, "relaxed": 0.693}, "link": "https://aclanthology.org/S14-2007.pdf#page=7"},
      {"model": "MindLab-UNAL", "score": 0.411, "setting": "Official run 1, Enhanced NER with MetaMap, train", "submitter": "MindLab-UNAL", "metrics": {"aP": 0.578, "aR": 0.515, "aF": 0.545, "aRP": 0.777, "aRR": 0.654, "aRF": 0.71, "relaxed": 0.797}, "link": "https://aclanthology.org/S14-2007.pdf#page=7"},
      {"model": "ULisboa", "score": 0.405, "setting": "Official run 2, Paper run 3, train", "submitter": "ULisboa", "metrics": {"aP": 0.752, "aR": 0.66, "aF": 0.703, "aRP": 0.909, "aRR": 0.806, "aRF": 0.855, "relaxed": 0.615}, "link": "https://aclanthology.org/S14-2007.pdf#page=7"},
      {"model": "ULisboa", "score": 0.404, "setting": "Official run 1, Paper run 2, train", "submitter": "ULisboa", "metrics": {"aP": 0.752, "aR": 0.66, "aF": 0.703, "aRP": 0.909, "aRR": 0.806, "aRF": 0.855, "relaxed": 0.612}, "link": "https://aclanthology.org/S14-2007.pdf#page=7"},
      {"model": "ULisboa", "score": 0.402, "setting": "Official run 0, Paper run 1, train", "submitter": "ULisboa", "metrics": {"aP": 0.753, "aR": 0.663, "aF": 0.705, "aRP": 0.914, "aRR": 0.815, "aRF": 0.862, "relaxed": 0.606}, "link": "https://aclanthology.org/S14-2007.pdf#page=7"},
      {"model": "TMUNSW", "score": 0.358, "setting": "Official run 1, CRF and MetaMap, train and development", "submitter": "TMU", "metrics": {"aP": 0.622, "aR": 0.429, "aF": 0.508, "aRP": 0.899, "aRR": 0.652, "aRF": 0.756, "relaxed": 0.834}, "link": "https://aclanthology.org/S14-2007.pdf#page=7"},
      {"model": "IITP", "score": 0.333, "setting": "Official run 0, Model-1, train and development", "submitter": "IITP", "metrics": {"aP": 0.5, "aR": 0.479, "aF": 0.489, "aRP": 0.815, "aRR": 0.797, "aRF": 0.806, "relaxed": 0.696}, "link": "https://aclanthology.org/S14-2007.pdf#page=7"},
      {"model": "IITP", "score": 0.332, "setting": "Official run 2, Model-3, train and development", "submitter": "IITP", "metrics": {"aP": 0.45, "aR": 0.481, "aF": 0.465, "aRP": 0.769, "aRR": 0.826, "aRF": 0.796, "relaxed": 0.691}, "link": "https://aclanthology.org/S14-2007.pdf#page=7"},
      {"model": "IITP", "score": 0.319, "setting": "Official run 1, Model-2, train and development", "submitter": "IITP", "metrics": {"aP": 0.473, "aR": 0.458, "aF": 0.465, "aRP": 0.789, "aRR": 0.776, "aRF": 0.782, "relaxed": 0.696}, "link": "https://aclanthology.org/S14-2007.pdf#page=7"},
      {"model": "ezDI", "score": 0.643, "setting": "System report, CRF and SVM, train and development", "submitter": "ezDI", "metrics": {"aP": 0.77, "aR": 0.74, "aF": 0.755, "aRP": 0.911, "aRR": 0.887, "aRF": 0.899, "relaxed": 0.868}, "link": "https://aclanthology.org/S14-2045.pdf#page=5"},
    ];
    return checked(rows, 30);
  },
};
export default board;
