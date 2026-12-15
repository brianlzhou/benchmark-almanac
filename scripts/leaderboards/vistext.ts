// VisText. Tables 1–4 and Appendices B–D.
// Mean single-reference BLEU on full VisText test captions, on a 0–1 scale. The authors fine-tuned each system on VisText. The separate L1 and L2/L3 scores cover only the models with semantic prefix-tuning.
// The source digest guards the reviewed values. Recheck the table if it changes.
import { createHash } from 'node:crypto';
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchBytes } from '../lib/util.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';

const feed = 'https://aclanthology.org/2023.acl-long.401.pdf';
const digest = 'd94174389a831b301ed8a45a7353aa450bb7092f53763648fb982e4870197aea';
const board: Leaderboard = {
  benchmark: 'vistext',
  static: 'paper',
  url: 'https://aclanthology.org/2023.acl-long.401/',
  feed,
  terms: "The ACL Anthology hosts the paper. See https://aclanthology.org/faq/copyright/ for rights and attribution.",
  headline: "Mean single-reference BLEU on full VisText test captions, on a 0–1 scale. The authors fine-tuned each system on VisText. The separate L1 and L2/L3 scores cover only the models with semantic prefix-tuning.",
  parts: {
    "l1Bleu": {"name": "L1 · BLEU", "unit": "score", "better": "higher"},
    "l23Bleu": {"name": "L2/L3 · BLEU", "unit": "score", "better": "higher"},
  },
  stats: {
    "batch": {"name": "Training batch size", "unit": "count"},
    "time": {"name": "Approximate training, evaluation and inference time", "unit": "hours", "better": "lower"},
    "epoch": {"name": "Approximate time per training epoch", "unit": "minutes", "better": "lower"},
    "bleuSd": {"name": "BLEU · standard deviation", "unit": "score"},
    "ppl": {"name": "Perplexity", "unit": "score", "better": "lower"},
    "pplSd": {"name": "Perplexity · standard deviation", "unit": "score"},
    "rg": {"name": "Relation generation", "unit": "score", "better": "higher"},
    "rgSd": {"name": "Relation generation · standard deviation", "unit": "score"},
    "rouge1": {"name": "ROUGE-1", "unit": "score", "better": "higher"},
    "rouge1Sd": {"name": "ROUGE-1 · standard deviation", "unit": "score"},
    "rouge2": {"name": "ROUGE-2", "unit": "score", "better": "higher"},
    "rouge2Sd": {"name": "ROUGE-2 · standard deviation", "unit": "score"},
    "rougeL": {"name": "ROUGE-L", "unit": "score", "better": "higher"},
    "rougeLSd": {"name": "ROUGE-L · standard deviation", "unit": "score"},
    "rougeLSum": {"name": "ROUGE-L Sum", "unit": "score", "better": "higher"},
    "rougeLSumSd": {"name": "ROUGE-L Sum · standard deviation", "unit": "score"},
    "wmd": {"name": "Word mover’s distance", "unit": "score", "better": "lower"},
    "wmdSd": {"name": "Word mover’s distance · standard deviation", "unit": "score"},
    "ter": {"name": "TER · edits per 100 words", "unit": "score", "better": "lower"},
    "terSd": {"name": "TER · edits per 100 words · standard deviation", "unit": "score"},
    "l1BleuSd": {"name": "L1 · BLEU · standard deviation", "unit": "score"},
    "l1Ppl": {"name": "L1 · Perplexity", "unit": "score", "better": "lower"},
    "l1PplSd": {"name": "L1 · Perplexity · standard deviation", "unit": "score"},
    "l1Rouge1": {"name": "L1 · ROUGE-1", "unit": "score", "better": "higher"},
    "l1Rouge1Sd": {"name": "L1 · ROUGE-1 · standard deviation", "unit": "score"},
    "l1Rouge2": {"name": "L1 · ROUGE-2", "unit": "score", "better": "higher"},
    "l1Rouge2Sd": {"name": "L1 · ROUGE-2 · standard deviation", "unit": "score"},
    "l1RougeL": {"name": "L1 · ROUGE-L", "unit": "score", "better": "higher"},
    "l1RougeLSd": {"name": "L1 · ROUGE-L · standard deviation", "unit": "score"},
    "l1RougeLSum": {"name": "L1 · ROUGE-L Sum", "unit": "score", "better": "higher"},
    "l1RougeLSumSd": {"name": "L1 · ROUGE-L Sum · standard deviation", "unit": "score"},
    "l1Wmd": {"name": "L1 · Word mover’s distance", "unit": "score", "better": "lower"},
    "l1WmdSd": {"name": "L1 · Word mover’s distance · standard deviation", "unit": "score"},
    "l1Ter": {"name": "L1 · TER · edits per 100 words", "unit": "score", "better": "lower"},
    "l1TerSd": {"name": "L1 · TER · edits per 100 words · standard deviation", "unit": "score"},
    "l23BleuSd": {"name": "L2/L3 · BLEU · standard deviation", "unit": "score"},
    "l23Ppl": {"name": "L2/L3 · Perplexity", "unit": "score", "better": "lower"},
    "l23PplSd": {"name": "L2/L3 · Perplexity · standard deviation", "unit": "score"},
    "l23Rouge1": {"name": "L2/L3 · ROUGE-1", "unit": "score", "better": "higher"},
    "l23Rouge1Sd": {"name": "L2/L3 · ROUGE-1 · standard deviation", "unit": "score"},
    "l23Rouge2": {"name": "L2/L3 · ROUGE-2", "unit": "score", "better": "higher"},
    "l23Rouge2Sd": {"name": "L2/L3 · ROUGE-2 · standard deviation", "unit": "score"},
    "l23RougeL": {"name": "L2/L3 · ROUGE-L", "unit": "score", "better": "higher"},
    "l23RougeLSd": {"name": "L2/L3 · ROUGE-L · standard deviation", "unit": "score"},
    "l23RougeLSum": {"name": "L2/L3 · ROUGE-L Sum", "unit": "score", "better": "higher"},
    "l23RougeLSumSd": {"name": "L2/L3 · ROUGE-L Sum · standard deviation", "unit": "score"},
    "l23Wmd": {"name": "L2/L3 · Word mover’s distance", "unit": "score", "better": "lower"},
    "l23WmdSd": {"name": "L2/L3 · Word mover’s distance · standard deviation", "unit": "score"},
    "l23Ter": {"name": "L2/L3 · TER · edits per 100 words", "unit": "score", "better": "lower"},
    "l23TerSd": {"name": "L2/L3 · TER · edits per 100 words · standard deviation", "unit": "score"},
  },
  async fetch() {
    const source = await fetchBytes(feed);
    if (createHash('sha256').update(new Uint8Array(source)).digest('hex') !== digest) {
      throw new Error('The source changed. Review the cited table before updating the scores.');
    }
    const rows: LeaderboardRow[] = [
      {"model": "T5 (Kantharaj et al., 2022) (VisText fine-tune)", "score": 0.3, "setting": "Data table, no prefix-tuning", "trials": 3, "metrics": {"bleuSd": 0.00127, "ppl": 28.51, "pplSd": 0.102, "rg": 1.69, "rgSd": 0.00813, "rouge1": 0.58, "rouge1Sd": 0.000867, "rouge2": 0.42, "rouge2Sd": 0.00173, "rougeL": 0.49, "rougeLSd": 0.000933, "rougeLSum": 0.49, "rougeLSumSd": 0.000967, "wmd": 0.67, "wmdSd": 0.00243, "ter": 66.99, "terSd": 0.0488, "batch": 2}},
      {"model": "T5 (Kantharaj et al., 2022) (VisText fine-tune)", "score": 0.3, "setting": "Data table, semantic prefix-tuning", "trials": 3, "metrics": {"bleuSd": 0.00223, "ppl": 31.15, "pplSd": 0.973, "rg": 1.69, "rgSd": 0.000867, "rouge1": 0.59, "rouge1Sd": 0.0012, "rouge2": 0.43, "rouge2Sd": 0.00147, "rougeL": 0.49, "rougeLSd": 0.0016, "rougeLSum": 0.49, "rougeLSumSd": 0.0016, "wmd": 0.67, "wmdSd": 0.00233, "ter": 66.97, "terSd": 0.307, "l1Bleu": 0.43, "l1BleuSd": 0.00133, "l1Ppl": 67.58, "l1PplSd": 2.56, "l1Rouge1": 0.73, "l1Rouge1Sd": 0.0003, "l1Rouge2": 0.61, "l1Rouge2Sd": 0.001, "l1RougeL": 0.63, "l1RougeLSd": 0.00133, "l1RougeLSum": 0.63, "l1RougeLSumSd": 0.0014, "l1Wmd": 0.58, "l1WmdSd": 0.00267, "l1Ter": 53.48, "l1TerSd": 0.0219, "l23Bleu": 0.07, "l23BleuSd": 0.000767, "l23Ppl": 41.17, "l23PplSd": 1.52, "l23Rouge1": 0.3, "l23Rouge1Sd": 0.00257, "l23Rouge2": 0.12, "l23Rouge2Sd": 0.00127, "l23RougeL": 0.26, "l23RougeLSd": 0.0018, "l23RougeLSum": 0.26, "l23RougeLSumSd": 0.00203, "l23Wmd": 0.92, "l23WmdSd": 0.0006, "l23Ter": 94.95, "l23TerSd": 1.53, "batch": 3}},
      {"model": "ByT5-small (VisText fine-tune)", "score": 0.32, "setting": "Scene graph, no prefix-tuning", "params": 0.3, "trials": 3, "metrics": {"bleuSd": 0.00407, "ppl": 20.96, "pplSd": 3.09, "rg": 1.82, "rgSd": 0.000267, "rouge1": 0.56, "rouge1Sd": 0.0142, "rouge2": 0.39, "rouge2Sd": 0.0162, "rougeL": 0.47, "rougeLSd": 0.0104, "rougeLSum": 0.47, "rougeLSumSd": 0.0104, "wmd": 0.68, "wmdSd": 0.00833, "ter": 69.34, "terSd": 2.31, "batch": 3, "time": 78}},
      {"model": "ByT5-small (VisText fine-tune)", "score": 0.32, "setting": "Data table, no prefix-tuning", "params": 0.3, "trials": 3, "metrics": {"bleuSd": 0.0024, "ppl": 20.65, "pplSd": 2.15, "rg": 1.69, "rgSd": 0.00127, "rouge1": 0.56, "rouge1Sd": 0.0073, "rouge2": 0.39, "rouge2Sd": 0.00883, "rougeL": 0.47, "rougeLSd": 0.0062, "rougeLSum": 0.47, "rougeLSumSd": 0.00613, "wmd": 0.68, "wmdSd": 0.0036, "ter": 70.21, "terSd": 0.79, "batch": 4, "time": 22}},
      {"model": "ByT5-small (VisText fine-tune)", "score": 0.32, "setting": "Scene graph, semantic prefix-tuning", "params": 0.3, "trials": 3, "metrics": {"bleuSd": 0.00213, "ppl": 20.02, "pplSd": 2.25, "rg": 1.78, "rgSd": 0.0425, "rouge1": 0.56, "rouge1Sd": 0.0067, "rouge2": 0.39, "rouge2Sd": 0.00623, "rougeL": 0.47, "rougeLSd": 0.00637, "rougeLSum": 0.47, "rougeLSumSd": 0.0064, "wmd": 0.68, "wmdSd": 0.0123, "ter": 72.55, "terSd": 1.75, "l1Bleu": 0.43, "l1BleuSd": 0.00467, "l1Ppl": 61.01, "l1PplSd": 3.41, "l1Rouge1": 0.74, "l1Rouge1Sd": 0.0027, "l1Rouge2": 0.61, "l1Rouge2Sd": 0.0068, "l1RougeL": 0.63, "l1RougeLSd": 0.000567, "l1RougeLSum": 0.63, "l1RougeLSumSd": 0.000533, "l1Wmd": 0.57, "l1WmdSd": 0.0172, "l1Ter": 53.05, "l1TerSd": 0.26, "l23Bleu": 0.07, "l23BleuSd": 0.00807, "l23Ppl": 18.81, "l23PplSd": 3.74, "l23Rouge1": 0.28, "l23Rouge1Sd": 0.0165, "l23Rouge2": 0.11, "l23Rouge2Sd": 0.00943, "l23RougeL": 0.25, "l23RougeLSd": 0.0102, "l23RougeLSum": 0.244, "l23RougeLSumSd": 0.0102, "l23Wmd": 0.92, "l23WmdSd": 0.0089, "l23Ter": 120.62, "l23TerSd": 6.72, "batch": 3, "time": 39}},
      {"model": "ByT5-small (VisText fine-tune)", "score": 0.32, "setting": "Data table, semantic prefix-tuning", "params": 0.3, "trials": 3, "metrics": {"bleuSd": 0.00423, "ppl": 24.23, "pplSd": 1.81, "rg": 1.73, "rgSd": 0.0865, "rouge1": 0.57, "rouge1Sd": 0.0059, "rouge2": 0.4, "rouge2Sd": 0.00557, "rougeL": 0.48, "rougeLSd": 0.00553, "rougeLSum": 0.48, "rougeLSumSd": 0.0056, "wmd": 0.67, "wmdSd": 0.00163, "ter": 70.29, "terSd": 2.04, "l1Bleu": 0.42, "l1BleuSd": 0.00273, "l1Ppl": 70.68, "l1PplSd": 4.33, "l1Rouge1": 0.74, "l1Rouge1Sd": 0.0054, "l1Rouge2": 0.62, "l1Rouge2Sd": 0.0065, "l1RougeL": 0.63, "l1RougeLSd": 0.0027, "l1RougeLSum": 0.63, "l1RougeLSumSd": 0.00297, "l1Wmd": 0.57, "l1WmdSd": 0.0133, "l1Ter": 53.27, "l1TerSd": 0.448, "l23Bleu": 0.07, "l23BleuSd": 0.00427, "l23Ppl": 23.9, "l23PplSd": 2.75, "l23Rouge1": 0.3, "l23Rouge1Sd": 0.0109, "l23Rouge2": 0.11, "l23Rouge2Sd": 0.0065, "l23RougeL": 0.25, "l23RougeLSd": 0.0074, "l23RougeLSum": 0.25, "l23RougeLSumSd": 0.00743, "l23Wmd": 0.92, "l23WmdSd": 0.0121, "l23Ter": 111.76, "l23TerSd": 8.77, "batch": 4, "time": 11}},
      {"model": "VL-T5 (VisText fine-tune)", "score": 0.07, "setting": "Image, no prefix-tuning", "trials": 3, "metrics": {"bleuSd": 0.00107, "ppl": 17.36, "pplSd": 0.946, "rg": 0.78, "rgSd": 0.0104, "rouge1": 0.34, "rouge1Sd": 0.00587, "rouge2": 0.14, "rouge2Sd": 0.0036, "rougeL": 0.25, "rougeLSd": 0.00403, "rougeLSum": 0.25, "rougeLSumSd": 0.00407, "wmd": 1.11, "wmdSd": 0.0071, "ter": 89.03, "terSd": 0.912, "batch": 32, "epoch": 2}},
      {"model": "VL-T5 (VisText fine-tune)", "score": 0.3, "setting": "Image and scene graph, no prefix-tuning", "trials": 3, "metrics": {"bleuSd": 0.00383, "ppl": 28.15, "pplSd": 2.26, "rg": 1.82, "rgSd": 0.0025, "rouge1": 0.59, "rouge1Sd": 0.0012, "rouge2": 0.43, "rouge2Sd": 0.00247, "rougeL": 0.49, "rougeLSd": 0.00253, "rougeLSum": 0.49, "rougeLSumSd": 0.00253, "wmd": 0.66, "wmdSd": 0.00153, "ter": 67.45, "terSd": 0.282, "batch": 4, "epoch": 10}},
      {"model": "VL-T5 (VisText fine-tune)", "score": 0.29, "setting": "Image and data table, no prefix-tuning", "trials": 3, "metrics": {"bleuSd": 0.0012, "ppl": 29.81, "pplSd": 0.262, "rg": 1.81, "rgSd": 0.0012, "rouge1": 0.59, "rouge1Sd": 0.000567, "rouge2": 0.44, "rouge2Sd": 0.00103, "rougeL": 0.49, "rougeLSd": 0.00217, "rougeLSum": 0.49, "rougeLSumSd": 0.00223, "wmd": 0.66, "wmdSd": 0.000633, "ter": 66.8, "terSd": 0.0277, "batch": 4, "epoch": 10}},
      {"model": "VL-T5 (VisText fine-tune)", "score": 0.07, "setting": "Image, semantic prefix-tuning", "trials": 3, "metrics": {"bleuSd": 0.00133, "ppl": 24.08, "pplSd": 1.77, "rg": 0.58, "rgSd": 0.0134, "rouge1": 0.33, "rouge1Sd": 0.0062, "rouge2": 0.13, "rouge2Sd": 0.00317, "rougeL": 0.23, "rougeLSd": 0.00467, "rougeLSum": 0.23, "rougeLSumSd": 0.00467, "wmd": 1.11, "wmdSd": 0.0019, "ter": 100.04, "terSd": 6.57, "l1Bleu": 0.09, "l1BleuSd": 0.0022, "l1Ppl": 70.14, "l1PplSd": 4.24, "l1Rouge1": 0.4, "l1Rouge1Sd": 0.0025, "l1Rouge2": 0.2, "l1Rouge2Sd": 0.00347, "l1RougeL": 0.3, "l1RougeLSd": 0.0025, "l1RougeLSum": 0.3, "l1RougeLSumSd": 0.00247, "l1Wmd": 1.09, "l1WmdSd": 0.00833, "l1Ter": 83.69, "l1TerSd": 0.325, "l23Bleu": 0.02, "l23BleuSd": 0.00273, "l23Ppl": 7.64, "l23PplSd": 0.719, "l23Rouge1": 0.17, "l23Rouge1Sd": 0.0122, "l23Rouge2": 0.03, "l23Rouge2Sd": 0.00383, "l23RougeL": 0.14, "l23RougeLSd": 0.0102, "l23RougeLSum": 0.14, "l23RougeLSumSd": 0.0102, "l23Wmd": 1.19, "l23WmdSd": 0.0074, "l23Ter": 148.95, "l23TerSd": 17.9, "batch": 32, "epoch": 3}},
      {"model": "VL-T5 (VisText fine-tune)", "score": 0.32, "setting": "Image and scene graph, semantic prefix-tuning", "trials": 3, "metrics": {"bleuSd": 0.0099, "ppl": 15.5, "pplSd": 0.445, "rg": 1.82, "rgSd": 0.000267, "rouge1": 0.54, "rouge1Sd": 0.00823, "rouge2": 0.38, "rouge2Sd": 0.00493, "rougeL": 0.45, "rougeLSd": 0.00363, "rougeLSum": 0.45, "rougeLSumSd": 0.00357, "wmd": 0.69, "wmdSd": 0.00713, "ter": 81.95, "terSd": 4.53, "l1Bleu": 0.43, "l1BleuSd": 0.00235, "l1Ppl": 55.66, "l1PplSd": 7.58, "l1Rouge1": 0.74, "l1Rouge1Sd": 0.00165, "l1Rouge2": 0.62, "l1Rouge2Sd": 0.0011, "l1RougeL": 0.63, "l1RougeLSd": 0.0015, "l1RougeLSum": 0.63, "l1RougeLSumSd": 0.0015, "l1Wmd": 0.58, "l1WmdSd": 0.00605, "l1Ter": 53.22, "l1TerSd": 0.127, "l23Bleu": 0.06, "l23BleuSd": 0.00485, "l23Ppl": 19.08, "l23PplSd": 0.666, "l23Rouge1": 0.26, "l23Rouge1Sd": 0.0113, "l23Rouge2": 0.1, "l23Rouge2Sd": 0.006, "l23RougeL": 0.22, "l23RougeLSd": 0.00665, "l23RougeLSum": 0.22, "l23RougeLSumSd": 0.00655, "l23Wmd": 0.93, "l23WmdSd": 0.0015, "l23Ter": 151.28, "l23TerSd": 11.7, "batch": 4, "epoch": 15}},
      {"model": "VL-T5 (VisText fine-tune)", "score": 0.32, "setting": "Image and data table, semantic prefix-tuning", "trials": 3, "metrics": {"bleuSd": 0.00287, "ppl": 17.29, "pplSd": 1.28, "rg": 1.81, "rgSd": 0.0045, "rouge1": 0.54, "rouge1Sd": 0.00667, "rouge2": 0.38, "rouge2Sd": 0.0075, "rougeL": 0.45, "rougeLSd": 0.0056, "rougeLSum": 0.45, "rougeLSumSd": 0.0055, "wmd": 0.68, "wmdSd": 0.00133, "ter": 80.21, "terSd": 1.34, "l1Bleu": 0.43, "l1BleuSd": 0.00153, "l1Ppl": 64.57, "l1PplSd": 1.05, "l1Rouge1": 0.74, "l1Rouge1Sd": 0.00107, "l1Rouge2": 0.62, "l1Rouge2Sd": 0.00143, "l1RougeL": 0.63, "l1RougeLSd": 0.0022, "l1RougeLSum": 0.63, "l1RougeLSumSd": 0.00227, "l1Wmd": 0.57, "l1WmdSd": 0.00447, "l1Ter": 53.47, "l1TerSd": 0.0681, "l23Bleu": 0.06, "l23BleuSd": 0.00513, "l23Ppl": 19.02, "l23PplSd": 1.79, "l23Rouge1": 0.27, "l23Rouge1Sd": 0.005, "l23Rouge2": 0.11, "l23Rouge2Sd": 0.00323, "l23RougeL": 0.23, "l23RougeLSd": 0.00347, "l23RougeLSum": 0.23, "l23RougeLSumSd": 0.00353, "l23Wmd": 0.92, "l23WmdSd": 0.0022, "l23Ter": 144.2, "l23TerSd": 6.11, "batch": 4, "epoch": 15}},
      {"model": "BART-base (VisText fine-tune)", "score": 0.27, "setting": "Scene graph, no prefix-tuning", "params": 0.14, "metrics": {"bleuSd": 0.00503, "ppl": 43.06, "pplSd": 5.76, "rg": 1.69, "rgSd": 0.0098, "rouge1": 0.59, "rouge1Sd": 0.000967, "rouge2": 0.43, "rouge2Sd": 0.00473, "rougeL": 0.48, "rougeLSd": 0.00207, "rougeLSum": 0.48, "rougeLSumSd": 0.002, "wmd": 0.65, "wmdSd": 0.00147, "ter": 67.08, "terSd": 0.15, "batch": 2}},
      {"model": "T5-small (VisText fine-tune)", "score": 0.3, "setting": "Scene graph, no prefix-tuning", "params": 0.06, "metrics": {"bleuSd": 0.00353, "ppl": 27.34, "pplSd": 1.85, "rg": 1.82, "rgSd": 0.000333, "rouge1": 0.58, "rouge1Sd": 0.00127, "rouge2": 0.42, "rouge2Sd": 0.00283, "rougeL": 0.49, "rougeLSd": 0.00137, "rougeLSum": 0.49, "rougeLSumSd": 0.0015, "wmd": 0.67, "wmdSd": 0.0016, "ter": 67.03, "terSd": 0.182, "batch": 2}},
      {"model": "T5-small (VisText fine-tune)", "score": 0.3, "setting": "Scene graph, semantic prefix-tuning", "params": 0.06, "metrics": {"bleuSd": 0.0054, "ppl": 29.52, "pplSd": 1.35, "rg": 1.15, "rgSd": 0.077, "rouge1": 0.52, "rouge1Sd": 0.0106, "rouge2": 0.35, "rouge2Sd": 0.00877, "rougeL": 0.43, "rougeLSd": 0.00783, "rougeLSum": 0.43, "rougeLSumSd": 0.0079, "wmd": 0.71, "wmdSd": 0.0122, "ter": 76.44, "terSd": 1.28, "l1Bleu": 0.42, "l1BleuSd": 0.00787, "l1Ppl": 73.01, "l1PplSd": 5.2, "l1Rouge1": 0.64, "l1Rouge1Sd": 0.0164, "l1Rouge2": 0.52, "l1Rouge2Sd": 0.0144, "l1RougeL": 0.56, "l1RougeLSd": 0.011, "l1RougeLSum": 0.56, "l1RougeLSumSd": 0.0109, "l1Wmd": 0.65, "l1WmdSd": 0.0106, "l1Ter": 62.76, "l1TerSd": 1.1, "l23Bleu": 0.06, "l23BleuSd": 0.00267, "l23Ppl": 35.81, "l23PplSd": 4.13, "l23Rouge1": 0.25, "l23Rouge1Sd": 0.00643, "l23Rouge2": 0.09, "l23Rouge2Sd": 0.00343, "l23RougeL": 0.22, "l23RougeLSd": 0.00573, "l23RougeLSum": 0.22, "l23RougeLSumSd": 0.0056, "l23Wmd": 0.99, "l23WmdSd": 0.0087, "l23Ter": 113.33, "l23TerSd": 2.94, "batch": 3}},
      {"model": "ByT5-small (VisText fine-tune)", "score": 0.32, "setting": "Scene graph, semantic prefix-tuning, new L1 generation seed", "params": 0.3, "metrics": {"bleuSd": 0.00447, "ppl": 21.77, "pplSd": 1.63, "rg": 1.82, "rgSd": 0, "rouge1": 0.57, "rouge1Sd": 0.00887, "rouge2": 0.4, "rouge2Sd": 0.0083, "rougeL": 0.47, "rougeLSd": 0.00773, "rougeLSum": 0.47, "rougeLSumSd": 0.00767, "wmd": 0.67, "wmdSd": 0.0037, "ter": 71.61, "terSd": 2.95, "l1Bleu": 0.43, "l1BleuSd": 0.0015, "l1Ppl": 68.24, "l1PplSd": 14.9, "l1Rouge1": 0.74, "l1Rouge1Sd": 0.000467, "l1Rouge2": 0.62, "l1Rouge2Sd": 6.67e-05, "l1RougeL": 0.63, "l1RougeLSd": 0.00297, "l1RougeLSum": 0.63, "l1RougeLSumSd": 0.00307, "l1Wmd": 0.56, "l1WmdSd": 0.0119, "l1Ter": 53.17, "l1TerSd": 0.172, "l23Bleu": 0.08, "l23BleuSd": 0.00593, "l23Ppl": 20.96, "l23PplSd": 2.71, "l23Rouge1": 0.29, "l23Rouge1Sd": 0.00577, "l23Rouge2": 0.11, "l23Rouge2Sd": 0.00233, "l23RougeL": 0.25, "l23RougeLSd": 0.0053, "l23RougeLSum": 0.25, "l23RougeLSumSd": 0.00527, "l23Wmd": 0.91, "l23WmdSd": 0.00183, "l23Ter": 116.36, "l23TerSd": 11.1, "batch": 3}},
    ];
    return checked(rows, 16);
  },
};
export default board;
