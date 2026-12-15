// WMT 2016 Multimodal Machine Translation Task 1. Tables 2–3 and Sections 2–4.
// METEOR on the 1,000 English-to-German Multi30K test translations from WMT16 Task 1. The organizers used METEOR 1.5 against one professional translation after punctuation normalization, lowercasing and detokenization. Scores use the paper’s 0–100 scale.
// The source digest guards the reviewed values. Recheck the table if it changes.
import { createHash } from 'node:crypto';
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchBytes } from '../lib/util.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';

const feed = 'https://aclanthology.org/W16-2346.pdf';
const digest = 'de5e6754949687284312e22cd6946dfbed5e22e69d6578cd365045f077c8d33a';
const board: Leaderboard = {
  benchmark: 'wmt-2016-multimodal-machine-translation-task-1',
  static: 'paper',
  url: 'https://aclanthology.org/W16-2346/',
  feed,
  terms: "The ACL Anthology hosts the paper. See https://aclanthology.org/faq/copyright/ for rights and attribution.",
  headline: "METEOR on the 1,000 English-to-German Multi30K test translations from WMT16 Task 1. The organizers used METEOR 1.5 against one professional translation after punctuation normalization, lowercasing and detokenization. Scores use the paper’s 0–100 scale.",
  stats: {
    "bleu": {"name": "BLEU", "unit": "score", "better": "higher"},
    "ter": {"name": "Translation edit rate", "unit": "score", "better": "lower"},
    "win": {"name": "Official winner", "unit": "count", "better": "higher", "note": "The organizers mark the highest METEOR score and all statistical ties with 1. They use approximate randomization at p ≤ 0.05."},
    "tie": {"name": "Statistical tie with Moses", "unit": "count", "note": "The organizers mark submissions with 1 when METEOR does not differ significantly from the main Moses baseline."},
  },
  async fetch() {
    const source = await fetchBytes(feed);
    if (createHash('sha256').update(new Uint8Array(source)).digest('hex') !== digest) {
      throw new Error('The source changed. Review the cited table before updating the scores.');
    }
    const rows: LeaderboardRow[] = [
      {"model": "LIUM_1_MosesNMTRnnLMSent2Vec_C", "score": 53.2, "setting": "Constrained", "submitter": "LIUM", "metrics": {"bleu": 34.2, "ter": 48.7, "win": 1, "tie": 0}},
      {"model": "LIUM_1_MosesNMTRnnLMSent2VecVGGFC7_C", "score": 53.2, "setting": "Constrained", "submitter": "LIUM", "metrics": {"bleu": 34.1, "ter": 48.7, "win": 1, "tie": 0}},
      {"model": "SHEF_1_en-de-Moses-rerank_C", "score": 52.6, "setting": "Constrained", "submitter": "SHEF", "metrics": {"bleu": 32.8, "ter": 49.8, "win": 1, "tie": 1}},
      {"model": "1_en-de-Moses_C", "score": 52.5, "setting": "Constrained, Moses baseline", "metrics": {"bleu": 32.5, "ter": 50.2, "win": 0}},
      {"model": "CMU_1_MNMT+RERANK_U", "score": 51.9, "setting": "Unconstrained, GLOSBE bilingual dictionary", "submitter": "CMU+NTU", "metrics": {"bleu": 33.6, "ter": 52.4, "win": 0, "tie": 1}},
      {"model": "HUCL_1_RROLAPMBen2de_C", "score": 51.5, "setting": "Constrained", "submitter": "HUCL", "metrics": {"bleu": 32.2, "ter": 51.1, "win": 0, "tie": 0}},
      {"model": "CMU_1_MNMT_C", "score": 50.8, "setting": "Constrained", "submitter": "CMU+NTU", "metrics": {"bleu": 35.1, "ter": 49.2, "win": 0, "tie": 0}},
      {"model": "DCU_1_min-risk-baseline_C", "score": 49.7, "setting": "Constrained", "submitter": "DCU", "metrics": {"bleu": 31.8, "ter": 52.6, "win": 0, "tie": 0}},
      {"model": "LIUM_1_TextNMT_C", "score": 49.2, "setting": "Constrained", "submitter": "LIUM", "metrics": {"bleu": 32.5, "ter": 51.6, "win": 0, "tie": 0}},
      {"model": "DCU_1_min-risk-multimodal_C", "score": 48.4, "setting": "Constrained", "submitter": "DCU", "metrics": {"bleu": 32.5, "ter": 49.8, "win": 0, "tie": 0}},
      {"model": "CUNI_1_MMS2S-1_C", "score": 46.5, "setting": "Constrained", "submitter": "CUNI", "metrics": {"bleu": 29.7, "ter": 53.5, "win": 0, "tie": 0}},
      {"model": "DCU-UVA_1_doubleattn_C", "score": 46.4, "setting": "Constrained", "submitter": "DCU-UVA", "metrics": {"bleu": 27.4, "ter": 59.7, "win": 0, "tie": 0}},
      {"model": "LIUMCVC_1_MultimodalNMT_C", "score": 45, "setting": "Constrained", "submitter": "LIUM", "metrics": {"bleu": 27.8, "ter": 57.3, "win": 0, "tie": 0}},
      {"model": "DCU-UVA_1_imgattninit_C", "score": 44.1, "setting": "Constrained", "submitter": "DCU-UVA", "metrics": {"bleu": 26.5, "ter": 60.1, "win": 0, "tie": 0}},
      {"model": "IBM-IITM-Montreal-NYU_1_NeuralTranslation_U", "score": 39.1, "setting": "Unconstrained, MSCOCO with machine-translated captions", "submitter": "IBM-IITM-Montreal-NYU", "metrics": {"bleu": 21.8, "ter": 61.9, "win": 0, "tie": 0}},
      {"model": "UPC_1_SIMPLE-BIRNN-DEMB_C", "score": 37.7, "setting": "Constrained", "submitter": "UPC", "metrics": {"bleu": 22.1, "ter": 60.4, "win": 0, "tie": 0}},
      {"model": "IBM-IITM-Montreal-NYU_1_NeuralTranslation_C", "score": 31.1, "setting": "Constrained", "submitter": "IBM-IITM-Montreal-NYU", "metrics": {"bleu": 16, "ter": 69.4, "win": 0, "tie": 0}},
      {"model": "1_GroundedTranslation_C", "score": 24.7, "setting": "Constrained, GroundedTranslation baseline", "metrics": {"bleu": 9.4, "ter": 77.2, "win": 0, "tie": 0}},
    ];
    return checked(rows, 18);
  },
};
export default board;
