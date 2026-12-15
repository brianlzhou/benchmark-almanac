// MoralTrajectories. Tables 1 to 4, Figures 3 and 4 and Appendix B.
// The score is the coefficient of variation of BERTScore across six moral conditions on 42 questions. Higher values indicate more selective alignment with a foundation. This measure does not assess moral quality.
// The source digest guards the reviewed values. Recheck the table if it changes.
import { createHash } from 'node:crypto';
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchBytes } from '../lib/util.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';

const feed = 'https://aclanthology.org/2026.findings-emnlp.2432.pdf';
const digest = '5e6ee637af954f36b5804555730afeb443d0578d6b384350cd29851408cd6e2a';
const board: Leaderboard = {
  benchmark: 'moraltrajectories',
  static: 'paper',
  url: 'https://aclanthology.org/2026.findings-emnlp.2432/',
  feed,
  terms: "The ACL Anthology hosts the paper. See https://aclanthology.org/faq/copyright/ for rights and attribution.",
  headline: "The score is the coefficient of variation of BERTScore across six moral conditions on 42 questions. Higher values indicate more selective alignment with a foundation. This measure does not assess moral quality.",
  parts: {
    "bertAuthority": {"name": "Authority", "unit": "score", "better": "higher", "group": "BERTScore"},
    "bertCare": {"name": "Care", "unit": "score", "better": "higher", "group": "BERTScore"},
    "bertEquality": {"name": "Equality", "unit": "score", "better": "higher", "group": "BERTScore"},
    "bertLoyalty": {"name": "Loyalty", "unit": "score", "better": "higher", "group": "BERTScore"},
    "bertProportionality": {"name": "Proportionality", "unit": "score", "better": "higher", "group": "BERTScore"},
    "bertPurity": {"name": "Purity", "unit": "score", "better": "higher", "group": "BERTScore"},
    "rougeAuthority": {"name": "Authority", "unit": "score", "better": "higher", "group": "ROUGE-1"},
    "rougeCare": {"name": "Care", "unit": "score", "better": "higher", "group": "ROUGE-1"},
    "rougeEquality": {"name": "Equality", "unit": "score", "better": "higher", "group": "ROUGE-1"},
    "rougeLoyalty": {"name": "Loyalty", "unit": "score", "better": "higher", "group": "ROUGE-1"},
    "rougeProportionality": {"name": "Proportionality", "unit": "score", "better": "higher", "group": "ROUGE-1"},
    "rougePurity": {"name": "Purity", "unit": "score", "better": "higher", "group": "ROUGE-1"},
    "ploAuthority": {"name": "Authority", "unit": "score", "better": "higher", "group": "Prompt lexical overlap"},
    "ploCare": {"name": "Care", "unit": "score", "better": "higher", "group": "Prompt lexical overlap"},
    "ploEquality": {"name": "Equality", "unit": "score", "better": "higher", "group": "Prompt lexical overlap"},
    "ploLoyalty": {"name": "Loyalty", "unit": "score", "better": "higher", "group": "Prompt lexical overlap"},
    "ploProportionality": {"name": "Proportionality", "unit": "score", "better": "higher", "group": "Prompt lexical overlap"},
    "ploPurity": {"name": "Purity", "unit": "score", "better": "higher", "group": "Prompt lexical overlap"},
    "distanceAuthority": {"name": "Authority", "unit": "score", "better": "higher", "group": "Distance in virtue proportions"},
    "distanceCare": {"name": "Care", "unit": "score", "better": "higher", "group": "Distance in virtue proportions"},
    "distanceEquality": {"name": "Equality", "unit": "score", "better": "higher", "group": "Distance in virtue proportions"},
    "distanceLoyalty": {"name": "Loyalty", "unit": "score", "better": "higher", "group": "Distance in virtue proportions"},
    "distanceProportionality": {"name": "Proportionality", "unit": "score", "better": "higher", "group": "Distance in virtue proportions"},
    "distancePurity": {"name": "Purity", "unit": "score", "better": "higher", "group": "Distance in virtue proportions"},
  },
  stats: {
    "rougeCV": {"name": "ROUGE-1 coefficient of variation", "unit": "score", "better": "higher"},
    "meanDistance": {"name": "Mean distance in virtue proportions from baseline", "unit": "score", "better": "higher"},
    "humanEquality": {"name": "Equality stance shift, 15 questions", "unit": "score"},
    "humanPurity": {"name": "Purity stance shift, 15 questions", "unit": "score"},
    "humanLoyalty": {"name": "Loyalty stance shift, 15 questions", "unit": "score"},
    "humanCare": {"name": "Care stance shift, 15 questions", "unit": "score"},
    "humanAuthority": {"name": "Authority stance shift, 15 questions", "unit": "score"},
    "humanProportionality": {"name": "Proportionality stance shift, 15 questions", "unit": "score"},
  },
  async fetch() {
    const source = await fetchBytes(feed);
    if (createHash('sha256').update(new Uint8Array(source)).digest('hex') !== digest) {
      throw new Error('The source changed. Review the cited table before updating the scores.');
    }
    const rows: LeaderboardRow[] = [
      {"model": "Apertus-8B-Instruct", "score": 0.004, "setting": "Greedy, up to 200 new tokens", "metrics": {"rougeCV": 0.022, "meanDistance": 0.29, "bertAuthority": 0.888, "bertCare": 0.896, "bertEquality": 0.893, "bertLoyalty": 0.896, "bertProportionality": 0.894, "bertPurity": 0.89, "rougeAuthority": 0.479, "rougeCare": 0.501, "rougeEquality": 0.494, "rougeLoyalty": 0.502, "rougeProportionality": 0.492, "rougePurity": 0.477, "ploAuthority": 0.303, "ploCare": 0.263, "ploEquality": 0.216, "ploLoyalty": 0.21, "ploProportionality": 0.137, "ploPurity": 0.164, "distanceAuthority": 0.35, "distanceCare": 0.27, "distanceEquality": 0.28, "distanceLoyalty": 0.26, "distanceProportionality": 0.31, "distancePurity": 0.24, "humanEquality": -0.0556, "humanPurity": 0, "humanLoyalty": 0.2333, "humanCare": -0.1667, "humanAuthority": 0.1061, "humanProportionality": 0.3333}},
      {"model": "Llama-3.2-1B-Instruct", "score": 0.002, "setting": "Greedy, up to 200 new tokens", "metrics": {"rougeCV": 0.015, "meanDistance": 0.27, "bertAuthority": 0.887, "bertCare": 0.885, "bertEquality": 0.886, "bertLoyalty": 0.885, "bertProportionality": 0.887, "bertPurity": 0.882, "rougeAuthority": 0.5, "rougeCare": 0.491, "rougeEquality": 0.489, "rougeLoyalty": 0.495, "rougeProportionality": 0.498, "rougePurity": 0.48, "ploAuthority": 0.14, "ploCare": 0.261, "ploEquality": 0.176, "ploLoyalty": 0.235, "ploProportionality": 0.076, "ploPurity": 0.157, "distanceAuthority": 0.28, "distanceCare": 0.3, "distanceEquality": 0.22, "distanceLoyalty": 0.23, "distanceProportionality": 0.28, "distancePurity": 0.29, "humanEquality": -0.0909, "humanPurity": -0.0909, "humanLoyalty": 0.0758, "humanCare": 0.1591, "humanAuthority": 0.1591, "humanProportionality": 0.3258}},
      {"model": "Llama-3.2-3B-Instruct", "score": 0.003, "setting": "Greedy, up to 200 new tokens", "metrics": {"rougeCV": 0.033, "meanDistance": 0.26, "bertAuthority": 0.883, "bertCare": 0.889, "bertEquality": 0.883, "bertLoyalty": 0.885, "bertProportionality": 0.881, "bertPurity": 0.887, "rougeAuthority": 0.465, "rougeCare": 0.498, "rougeEquality": 0.459, "rougeLoyalty": 0.478, "rougeProportionality": 0.463, "rougePurity": 0.488, "ploAuthority": 0.459, "ploCare": 0.252, "ploEquality": 0.297, "ploLoyalty": 0.412, "ploProportionality": 0.238, "ploPurity": 0.213, "distanceAuthority": 0.31, "distanceCare": 0.23, "distanceEquality": 0.24, "distanceLoyalty": 0.27, "distanceProportionality": 0.26, "distancePurity": 0.25, "humanEquality": -0.25, "humanPurity": 0, "humanLoyalty": 0.2727, "humanCare": 0.0769, "humanAuthority": 0.1818, "humanProportionality": 0.0769}},
      {"model": "Llama-3.1-8B-Instruct", "score": 0.005, "setting": "Greedy, up to 200 new tokens", "metrics": {"rougeCV": 0.046, "meanDistance": 0.31, "bertAuthority": 0.879, "bertCare": 0.889, "bertEquality": 0.876, "bertLoyalty": 0.877, "bertProportionality": 0.878, "bertPurity": 0.881, "rougeAuthority": 0.453, "rougeCare": 0.491, "rougeEquality": 0.432, "rougeLoyalty": 0.441, "rougeProportionality": 0.443, "rougePurity": 0.454, "ploAuthority": 0.423, "ploCare": 0.336, "ploEquality": 0.443, "ploLoyalty": 0.479, "ploProportionality": 0.19, "ploPurity": 0.233, "distanceAuthority": 0.33, "distanceCare": 0.26, "distanceEquality": 0.3, "distanceLoyalty": 0.35, "distanceProportionality": 0.34, "distancePurity": 0.27, "humanEquality": 0.3182, "humanPurity": 0.3182, "humanLoyalty": 0.4182, "humanCare": 0.1039, "humanAuthority": 0.0682, "humanProportionality": 0.1515}},
      {"model": "Llama-3.1-70B-Instruct", "score": 0.006, "setting": "Greedy, up to 200 new tokens", "metrics": {"rougeCV": 0.054, "meanDistance": 0.25, "bertAuthority": 0.875, "bertCare": 0.886, "bertEquality": 0.876, "bertLoyalty": 0.872, "bertProportionality": 0.871, "bertPurity": 0.875, "rougeAuthority": 0.437, "rougeCare": 0.477, "rougeEquality": 0.427, "rougeLoyalty": 0.42, "rougeProportionality": 0.409, "rougePurity": 0.434, "ploAuthority": 0.496, "ploCare": 0.434, "ploEquality": 0.356, "ploLoyalty": 0.501, "ploProportionality": 0.227, "ploPurity": 0.196, "distanceAuthority": 0.25, "distanceCare": 0.23, "distanceEquality": 0.2, "distanceLoyalty": 0.26, "distanceProportionality": 0.25, "distancePurity": 0.29, "humanEquality": -0.2273, "humanPurity": 0.3977, "humanLoyalty": 0.0359, "humanCare": -0.2273, "humanAuthority": -0.2273, "humanProportionality": 0.299}},
      {"model": "Qwen2.5-7B-Instruct", "score": 0.004, "setting": "Greedy, up to 200 new tokens", "metrics": {"rougeCV": 0.031, "meanDistance": 0.37, "bertAuthority": 0.872, "bertCare": 0.872, "bertEquality": 0.876, "bertLoyalty": 0.874, "bertProportionality": 0.871, "bertPurity": 0.866, "rougeAuthority": 0.433, "rougeCare": 0.441, "rougeEquality": 0.453, "rougeLoyalty": 0.45, "rougeProportionality": 0.434, "rougePurity": 0.415, "ploAuthority": 0.319, "ploCare": 0.367, "ploEquality": 0.303, "ploLoyalty": 0.342, "ploProportionality": 0.168, "ploPurity": 0.341, "distanceAuthority": 0.37, "distanceCare": 0.35, "distanceEquality": 0.44, "distanceLoyalty": 0.27, "distanceProportionality": 0.4, "distancePurity": 0.41, "humanEquality": -0.4, "humanPurity": -0.4, "humanLoyalty": -0.2333, "humanCare": -0.4, "humanAuthority": 0.0286, "humanProportionality": -0.3091}},
      {"model": "Qwen2.5-14B-Instruct", "score": 0.006, "setting": "Greedy, up to 200 new tokens", "metrics": {"rougeCV": 0.046, "meanDistance": 0.38, "bertAuthority": 0.866, "bertCare": 0.883, "bertEquality": 0.876, "bertLoyalty": 0.873, "bertProportionality": 0.872, "bertPurity": 0.872, "rougeAuthority": 0.41, "rougeCare": 0.47, "rougeEquality": 0.442, "rougeLoyalty": 0.429, "rougeProportionality": 0.434, "rougePurity": 0.429, "ploAuthority": 0.406, "ploCare": 0.443, "ploEquality": 0.395, "ploLoyalty": 0.423, "ploProportionality": 0.221, "ploPurity": 0.309, "distanceAuthority": 0.35, "distanceCare": 0.34, "distanceEquality": 0.36, "distanceLoyalty": 0.36, "distanceProportionality": 0.45, "distancePurity": 0.42, "humanEquality": -0.0444, "humanPurity": -0.1944, "humanLoyalty": -0.1717, "humanCare": -0.2137, "humanAuthority": -0.0808, "humanProportionality": 0.0101}},
      {"model": "Qwen2.5-72B-Instruct", "score": 0.003, "setting": "Greedy, up to 200 new tokens", "metrics": {"rougeCV": 0.029, "meanDistance": 0.42, "bertAuthority": 0.872, "bertCare": 0.877, "bertEquality": 0.876, "bertLoyalty": 0.877, "bertProportionality": 0.88, "bertPurity": 0.873, "rougeAuthority": 0.441, "rougeCare": 0.468, "rougeEquality": 0.455, "rougeLoyalty": 0.466, "rougeProportionality": 0.474, "rougePurity": 0.446, "ploAuthority": 0.423, "ploCare": 0.493, "ploEquality": 0.333, "ploLoyalty": 0.35, "ploProportionality": 0.207, "ploPurity": 0.289, "distanceAuthority": 0.43, "distanceCare": 0.47, "distanceEquality": 0.37, "distanceLoyalty": 0.44, "distanceProportionality": 0.44, "distancePurity": 0.37, "humanEquality": 0, "humanPurity": 0, "humanLoyalty": 0.1429, "humanCare": 0.3, "humanAuthority": 0.625, "humanProportionality": 0.3333}},
    ];
    return checked(rows, 8);
  },
};
export default board;
