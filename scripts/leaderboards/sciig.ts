// SciIG. Table 2, Sections 4–5 and Appendix B, with the five rubric dimensions in Table 8.
// We average GPT-4o’s five 0–1 ratings for coverage, faithfulness, consistency, citation quality and narrative quality. We weight the NAACL and ICLR means by their 800 and 3,100 samples. The paper also reports automatic metrics and makes an overall qualitative comparison.
// The source digest guards the reviewed values. Recheck the table if it changes.
import { createHash } from 'node:crypto';
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchBytes } from '../lib/util.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';

const feed = 'https://aclanthology.org/2026.emnlp-main.1288.pdf';
const digest = 'bc5c89cc921d40a0f37aad86803c55ed6efc66e580826bd3da628a47205e933b';
const board: Leaderboard = {
  benchmark: 'sciig',
  static: 'paper',
  url: 'https://aclanthology.org/2026.emnlp-main.1288/',
  feed,
  terms: "The ACL Anthology hosts the paper. See https://aclanthology.org/faq/copyright/ for rights and attribution.",
  headline: "We average GPT-4o’s five 0–1 ratings for coverage, faithfulness, consistency, citation quality and narrative quality. We weight the NAACL and ICLR means by their 800 and 3,100 samples. The paper also reports automatic metrics and makes an overall qualitative comparison.",
  parts: {
    "mean0": {"name": "NAACL 2025", "unit": "score", "better": "higher", "group": "Judge mean"},
    "m0x0": {"name": "ROUGE-1", "unit": "score", "better": "higher", "group": "NAACL 2025 automatic"},
    "m0x1": {"name": "ROUGE-2", "unit": "score", "better": "higher", "group": "NAACL 2025 automatic"},
    "m0x2": {"name": "ROUGE-L", "unit": "score", "better": "higher", "group": "NAACL 2025 automatic"},
    "m0x3": {"name": "BLEU", "unit": "score", "better": "higher", "group": "NAACL 2025 automatic"},
    "m0x4": {"name": "METEOR", "unit": "score", "better": "higher", "group": "NAACL 2025 automatic"},
    "m0x5": {"name": "BERTScore", "unit": "score", "better": "higher", "group": "NAACL 2025 automatic"},
    "m0x6": {"name": "BLEURT", "unit": "score", "better": "higher", "group": "NAACL 2025 automatic"},
    "m0x7": {"name": "Contextual relevance", "unit": "score", "better": "higher", "group": "NAACL 2025 automatic"},
    "m0x8": {"name": "Reference-based coverage", "unit": "score", "better": "higher", "group": "NAACL 2025 automatic"},
    "m0x9": {"name": "Reference-free coverage", "unit": "score", "better": "higher", "group": "NAACL 2025 automatic"},
    "m0x10": {"name": "Content coverage", "unit": "score", "better": "higher", "group": "NAACL 2025 judge"},
    "m0x11": {"name": "Keyphrase faithfulness", "unit": "score", "better": "higher", "group": "NAACL 2025 automatic"},
    "m0x12": {"name": "Faithfulness", "unit": "score", "better": "higher", "group": "NAACL 2025 judge"},
    "m0x13": {"name": "Keyphrase consistency", "unit": "score", "better": "higher", "group": "NAACL 2025 automatic"},
    "m0x14": {"name": "Consistency", "unit": "score", "better": "higher", "group": "NAACL 2025 judge"},
    "m0x15": {"name": "Citation recall", "unit": "score", "better": "higher", "group": "NAACL 2025 automatic"},
    "m0x16": {"name": "Citation precision", "unit": "score", "better": "higher", "group": "NAACL 2025 automatic"},
    "m0x17": {"name": "Citation quality", "unit": "score", "better": "higher", "group": "NAACL 2025 judge"},
    "m0x18": {"name": "Perplexity", "unit": "score", "better": "lower", "group": "NAACL 2025 automatic"},
    "m0x19": {"name": "Narrative quality", "unit": "score", "better": "higher", "group": "NAACL 2025 judge"},
    "mean1": {"name": "ICLR 2025", "unit": "score", "better": "higher", "group": "Judge mean"},
    "m1x0": {"name": "ROUGE-1", "unit": "score", "better": "higher", "group": "ICLR 2025 automatic"},
    "m1x1": {"name": "ROUGE-2", "unit": "score", "better": "higher", "group": "ICLR 2025 automatic"},
    "m1x2": {"name": "ROUGE-L", "unit": "score", "better": "higher", "group": "ICLR 2025 automatic"},
    "m1x3": {"name": "BLEU", "unit": "score", "better": "higher", "group": "ICLR 2025 automatic"},
    "m1x4": {"name": "METEOR", "unit": "score", "better": "higher", "group": "ICLR 2025 automatic"},
    "m1x5": {"name": "BERTScore", "unit": "score", "better": "higher", "group": "ICLR 2025 automatic"},
    "m1x6": {"name": "BLEURT", "unit": "score", "better": "higher", "group": "ICLR 2025 automatic"},
    "m1x7": {"name": "Contextual relevance", "unit": "score", "better": "higher", "group": "ICLR 2025 automatic"},
    "m1x8": {"name": "Reference-based coverage", "unit": "score", "better": "higher", "group": "ICLR 2025 automatic"},
    "m1x9": {"name": "Reference-free coverage", "unit": "score", "better": "higher", "group": "ICLR 2025 automatic"},
    "m1x10": {"name": "Content coverage", "unit": "score", "better": "higher", "group": "ICLR 2025 judge"},
    "m1x11": {"name": "Keyphrase faithfulness", "unit": "score", "better": "higher", "group": "ICLR 2025 automatic"},
    "m1x12": {"name": "Faithfulness", "unit": "score", "better": "higher", "group": "ICLR 2025 judge"},
    "m1x13": {"name": "Keyphrase consistency", "unit": "score", "better": "higher", "group": "ICLR 2025 automatic"},
    "m1x14": {"name": "Consistency", "unit": "score", "better": "higher", "group": "ICLR 2025 judge"},
    "m1x15": {"name": "Citation recall", "unit": "score", "better": "higher", "group": "ICLR 2025 automatic"},
    "m1x16": {"name": "Citation precision", "unit": "score", "better": "higher", "group": "ICLR 2025 automatic"},
    "m1x17": {"name": "Citation quality", "unit": "score", "better": "higher", "group": "ICLR 2025 judge"},
    "m1x18": {"name": "Perplexity", "unit": "score", "better": "lower", "group": "ICLR 2025 automatic"},
    "m1x19": {"name": "Narrative quality", "unit": "score", "better": "higher", "group": "ICLR 2025 judge"},
  },
  stats: {
    "judge10": {"name": "Judge rating for content coverage", "unit": "score", "better": "higher"},
    "judge12": {"name": "Judge rating for faithfulness", "unit": "score", "better": "higher"},
    "judge14": {"name": "Judge rating for consistency", "unit": "score", "better": "higher"},
    "judge17": {"name": "Judge rating for citation quality", "unit": "score", "better": "higher"},
    "judge19": {"name": "Judge rating for narrative quality", "unit": "score", "better": "higher"},
  },
  async fetch() {
    const source = await fetchBytes(feed);
    if (createHash('sha256').update(new Uint8Array(source)).digest('hex') !== digest) {
      throw new Error('The source changed. Review the cited table before updating the scores.');
    }
    const rows: LeaderboardRow[] = [
      {"model": "DeepSeek-V3-0324", "score": 0.79080974, "setting": "Elaborate, zero-shot, temperature 0.7, top-p 0.95, fixed seed", "metrics": {"mean0": 0.80286, "m0x0": 0.4161, "m0x1": 0.1232, "m0x2": 0.1649, "m0x3": 0.1175, "m0x4": 0.2669, "m0x5": 0.8415, "m0x6": 0.32, "m0x7": 0.9691, "m0x8": 0.4435, "m0x9": 0.3913, "m0x10": 0.6907, "m0x11": 0.3138, "m0x12": 0.7873, "m0x13": 0.2133, "m0x14": 0.8788, "m0x15": 0.5158, "m0x16": 0.8819, "m0x17": 0.7683, "m0x18": 28.5031, "m0x19": 0.8892, "mean1": 0.7877, "m1x0": 0.3863, "m1x1": 0.1195, "m1x2": 0.1531, "m1x3": 0.0781, "m1x4": 0.2245, "m1x5": 0.8377, "m1x6": 0.3171, "m1x7": 0.9687, "m1x8": 0.4461, "m1x9": 0.3547, "m1x10": 0.6567, "m1x11": 0.2892, "m1x12": 0.7825, "m1x13": 0.2121, "m1x14": 0.8583, "m1x15": 0.4954, "m1x16": 0.8686, "m1x17": 0.7575, "m1x18": 36.9546, "m1x19": 0.8835, "judge10": 0.66367436, "judge12": 0.78348462, "judge14": 0.86250513, "judge17": 0.75971538, "judge19": 0.88466923}},
      {"model": "Gemma-3-12B-IT", "score": 0.8170159, "setting": "Elaborate, zero-shot, temperature 0.7, top-p 0.95, fixed seed", "metrics": {"mean0": 0.817, "m0x0": 0.4361, "m0x1": 0.1304, "m0x2": 0.1725, "m0x3": 0.1232, "m0x4": 0.2851, "m0x5": 0.8475, "m0x6": 0.3088, "m0x7": 0.9713, "m0x8": 0.4513, "m0x9": 0.3666, "m0x10": 0.7051, "m0x11": 0.2933, "m0x12": 0.8042, "m0x13": 0.217, "m0x14": 0.891, "m0x15": 0.5763, "m0x16": 0.9049, "m0x17": 0.7959, "m0x18": 32.3897, "m0x19": 0.8888, "mean1": 0.81702, "m1x0": 0.4342, "m1x1": 0.134, "m1x2": 0.17, "m1x3": 0.0979, "m1x4": 0.26, "m1x5": 0.8449, "m1x6": 0.3032, "m1x7": 0.9729, "m1x8": 0.4732, "m1x9": 0.3448, "m1x10": 0.697, "m1x11": 0.2786, "m1x12": 0.8088, "m1x13": 0.2197, "m1x14": 0.8873, "m1x15": 0.5413, "m1x16": 0.8965, "m1x17": 0.8021, "m1x18": 29.1004, "m1x19": 0.8899, "judge10": 0.69866154, "judge12": 0.80785641, "judge14": 0.88805897, "judge17": 0.80082821, "judge19": 0.88967436}},
      {"model": "Llama-4-Maverick-17B-128E-Instruct", "score": 0.81739231, "setting": "Elaborate, zero-shot, temperature 0.7, top-p 0.95, fixed seed", "metrics": {"mean0": 0.82364, "m0x0": 0.4402, "m0x1": 0.1509, "m0x2": 0.1894, "m0x3": 0.1198, "m0x4": 0.27, "m0x5": 0.8448, "m0x6": 0.3339, "m0x7": 0.9684, "m0x8": 0.4845, "m0x9": 0.4367, "m0x10": 0.7019, "m0x11": 0.3455, "m0x12": 0.8157, "m0x13": 0.2393, "m0x14": 0.8954, "m0x15": 0.5574, "m0x16": 0.9357, "m0x17": 0.8051, "m0x18": 18.487, "m0x19": 0.9001, "mean1": 0.81578, "m1x0": 0.4298, "m1x1": 0.1537, "m1x2": 0.183, "m1x3": 0.0874, "m1x4": 0.2418, "m1x5": 0.8403, "m1x6": 0.329, "m1x7": 0.9696, "m1x8": 0.4794, "m1x9": 0.4097, "m1x10": 0.6809, "m1x11": 0.3318, "m1x12": 0.8149, "m1x13": 0.2214, "m1x14": 0.8826, "m1x15": 0.5505, "m1x16": 0.9238, "m1x17": 0.8019, "m1x18": 21.1194, "m1x19": 0.8986, "judge10": 0.68520769, "judge12": 0.8150641, "judge14": 0.88522564, "judge17": 0.80255641, "judge19": 0.89890769}},
      {"model": "Mistral-Small-3.1-24B-Instruct-2503", "score": 0.80065282, "setting": "Elaborate, zero-shot, temperature 0.7, top-p 0.95, fixed seed", "metrics": {"mean0": 0.80636, "m0x0": 0.4388, "m0x1": 0.134, "m0x2": 0.1765, "m0x3": 0.1278, "m0x4": 0.29, "m0x5": 0.8467, "m0x6": 0.3236, "m0x7": 0.9694, "m0x8": 0.4692, "m0x9": 0.3959, "m0x10": 0.7008, "m0x11": 0.323, "m0x12": 0.7874, "m0x13": 0.223, "m0x14": 0.885, "m0x15": 0.4914, "m0x16": 0.8889, "m0x17": 0.7658, "m0x18": 25.6458, "m0x19": 0.8928, "mean1": 0.79918, "m1x0": 0.4326, "m1x1": 0.1344, "m1x2": 0.1715, "m1x3": 0.0977, "m1x4": 0.2592, "m1x5": 0.8427, "m1x6": 0.3194, "m1x7": 0.97, "m1x8": 0.4725, "m1x9": 0.3847, "m1x10": 0.6833, "m1x11": 0.3067, "m1x12": 0.7861, "m1x13": 0.2187, "m1x14": 0.8761, "m1x15": 0.4671, "m1x16": 0.8822, "m1x17": 0.7597, "m1x18": 29.2585, "m1x19": 0.8907, "judge10": 0.68688974, "judge12": 0.78636667, "judge14": 0.87792564, "judge17": 0.76095128, "judge19": 0.89113077}},
      {"model": "GPT-4o", "score": 0.81855436, "setting": "Elaborate, zero-shot, temperature 0.7, top-p 0.95, fixed seed", "metrics": {"mean0": 0.82388, "m0x0": 0.4282, "m0x1": 0.131, "m0x2": 0.1754, "m0x3": 0.1043, "m0x4": 0.2658, "m0x5": 0.8422, "m0x6": 0.3262, "m0x7": 0.9696, "m0x8": 0.4713, "m0x9": 0.4035, "m0x10": 0.7054, "m0x11": 0.3263, "m0x12": 0.8141, "m0x13": 0.2248, "m0x14": 0.8945, "m0x15": 0.4826, "m0x16": 0.9097, "m0x17": 0.805, "m0x18": 21.8494, "m0x19": 0.9004, "mean1": 0.81718, "m1x0": 0.4154, "m1x1": 0.1289, "m1x2": 0.1689, "m1x3": 0.0762, "m1x4": 0.2358, "m1x5": 0.8377, "m1x6": 0.3225, "m1x7": 0.9707, "m1x8": 0.4697, "m1x9": 0.3664, "m1x10": 0.6879, "m1x11": 0.2941, "m1x12": 0.8138, "m1x13": 0.2208, "m1x14": 0.8868, "m1x15": 0.4657, "m1x16": 0.8942, "m1x17": 0.7968, "m1x18": 22.0046, "m1x19": 0.9006, "judge10": 0.69148974, "judge12": 0.81386154, "judge14": 0.88837949, "judge17": 0.79848205, "judge19": 0.90055897}},
    ];
    return checked(rows, 5);
  },
};
export default board;
