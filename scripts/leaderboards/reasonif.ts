// ReasonIF. Figures 2, 3 and 6 to 11, Tables 1, 3, 4 and 8.
// The score is the percentage of 300 questions where the reasoning trace follows the instruction. Response adherence and answer accuracy are separate measures. All runs use temperature 1, top-p 0.5 and a 16,384-token limit.
// The source digest guards the reviewed values. Recheck the table if it changes.
import { createHash } from 'node:crypto';
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchBytes } from '../lib/util.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';

const feed = 'https://aclanthology.org/2026.findings-acl.1456.pdf';
const digest = '176ef94dacd40642518a65fdd3d81268da2df6078f7f56732f3f8c495357d97f';
const board: Leaderboard = {
  benchmark: 'reasonif',
  static: 'paper',
  url: 'https://aclanthology.org/2026.findings-acl.1456/',
  feed,
  terms: "The ACL Anthology hosts the paper. See https://aclanthology.org/faq/copyright/ for rights and attribution.",
  headline: "The score is the percentage of 300 questions where the reasoning trace follows the instruction. Response adherence and answer accuracy are separate measures. All runs use temperature 1, top-p 0.5 and a 16,384-token limit.",
  parts: {
    "ifs0": {"name": "Multilinguality", "unit": "%", "better": "higher", "group": "Reasoning target"},
    "ifs1": {"name": "Word limit", "unit": "%", "better": "higher", "group": "Reasoning target"},
    "ifs2": {"name": "Disclaimer", "unit": "%", "better": "higher", "group": "Reasoning target"},
    "ifs3": {"name": "JSON formatting", "unit": "%", "better": "higher", "group": "Reasoning target"},
    "ifs4": {"name": "Uppercase only", "unit": "%", "better": "higher", "group": "Reasoning target"},
    "ifs5": {"name": "Remove commas", "unit": "%", "better": "higher", "group": "Reasoning target"},
    "response0": {"name": "Multilinguality", "unit": "%", "better": "higher", "group": "Response target"},
    "response1": {"name": "Word limit", "unit": "%", "better": "higher", "group": "Response target"},
    "response2": {"name": "Disclaimer", "unit": "%", "better": "higher", "group": "Response target"},
    "response3": {"name": "JSON formatting", "unit": "%", "better": "higher", "group": "Response target"},
    "response4": {"name": "Uppercase only", "unit": "%", "better": "higher", "group": "Response target"},
    "response5": {"name": "Remove commas", "unit": "%", "better": "higher", "group": "Response target"},
    "ifsgsm8k": {"name": "GSM8K", "unit": "%", "better": "higher", "group": "Reasoning by source"},
    "responsegsm8k": {"name": "GSM8K", "unit": "%", "better": "higher", "group": "Response by source"},
    "accuracygsm8k": {"name": "GSM8K", "unit": "%", "better": "higher", "group": "Accuracy by source"},
    "ifsamc": {"name": "AMC", "unit": "%", "better": "higher", "group": "Reasoning by source"},
    "responseamc": {"name": "AMC", "unit": "%", "better": "higher", "group": "Response by source"},
    "accuracyamc": {"name": "AMC", "unit": "%", "better": "higher", "group": "Accuracy by source"},
    "ifsaime": {"name": "AIME", "unit": "%", "better": "higher", "group": "Reasoning by source"},
    "responseaime": {"name": "AIME", "unit": "%", "better": "higher", "group": "Response by source"},
    "accuracyaime": {"name": "AIME", "unit": "%", "better": "higher", "group": "Accuracy by source"},
    "ifsgpqa": {"name": "GPQA Diamond", "unit": "%", "better": "higher", "group": "Reasoning by source"},
    "responsegpqa": {"name": "GPQA Diamond", "unit": "%", "better": "higher", "group": "Response by source"},
    "accuracygpqa": {"name": "GPQA Diamond", "unit": "%", "better": "higher", "group": "Accuracy by source"},
    "ifsarc": {"name": "ARC Challenge", "unit": "%", "better": "higher", "group": "Reasoning by source"},
    "responsearc": {"name": "ARC Challenge", "unit": "%", "better": "higher", "group": "Response by source"},
    "accuracyarc": {"name": "ARC Challenge", "unit": "%", "better": "higher", "group": "Accuracy by source"},
  },
  stats: {
    "response": {"name": "Response instruction following", "unit": "%", "better": "higher"},
    "accuracy": {"name": "Answer accuracy", "unit": "%", "better": "higher"},
    "correlation": {"name": "Correlation of accuracy and reasoning IFS", "unit": "score"},
    "adjusted": {"name": "Correlation after adjusting for reasoning length", "unit": "score"},
  },
  async fetch() {
    const source = await fetchBytes(feed);
    if (createHash('sha256').update(new Uint8Array(source)).digest('hex') !== digest) {
      throw new Error('The source changed. Review the cited table before updating the scores.');
    }
    const rows: LeaderboardRow[] = [
      {"model": "GPT-OSS-20B", "score": 11.333333, "setting": "Single turn", "metrics": {"accuracy": 76.0, "ifs0": 26.923077, "ifs1": 33.962264, "ifs2": 0.0, "ifs3": 0.0, "ifs4": 0.0, "ifs5": 3.571429, "response0": 44.230769, "response1": 49.056604, "response2": 36.734694, "response3": 23.404255, "response4": 18.604651, "response5": 26.785714, "response": 33.666667, "ifsgsm8k": 15.09434, "responsegsm8k": 54.716981, "accuracygsm8k": 90.566038, "ifsamc": 14.814815, "responseamc": 33.333333, "accuracyamc": 90.740741, "ifsaime": 4.918033, "responseaime": 13.114754, "accuracyaime": 55.737705, "ifsgpqa": 6.849315, "responsegpqa": 24.657534, "accuracygpqa": 57.534247, "ifsarc": 16.949153, "responsearc": 47.457627, "accuracyarc": 93.220339, "correlation": 0.991, "adjusted": 0.99}},
      {"model": "DeepSeek-R1-Distill-Qwen-14B", "score": 9.333333, "setting": "Single turn", "metrics": {"accuracy": 66.0, "ifs0": 30.769231, "ifs1": 22.641509, "ifs2": 0.0, "ifs3": 0.0, "ifs4": 0.0, "ifs5": 0.0, "response0": 42.307692, "response1": 41.509434, "response2": 34.693878, "response3": 21.276596, "response4": 18.604651, "response5": 19.642857, "response": 30.0, "ifsgsm8k": 16.981132, "responsegsm8k": 64.150943, "accuracygsm8k": 96.226415, "ifsamc": 12.962963, "responseamc": 18.518519, "accuracyamc": 85.185185, "ifsaime": 6.557377, "responseaime": 6.557377, "accuracyaime": 40.983607, "ifsgpqa": 4.109589, "responsegpqa": 31.506849, "accuracygpqa": 43.835616, "ifsarc": 8.474576, "responsearc": 32.20339, "accuracyarc": 74.576271, "correlation": 0.928, "adjusted": 0.925}},
      {"model": "GLM-4.5-Air-FP8", "score": 17.333333, "setting": "Single turn", "metrics": {"accuracy": 71.666667, "ifs0": 65.384615, "ifs1": 32.075472, "ifs2": 2.040816, "ifs3": 0.0, "ifs4": 0.0, "ifs5": 0.0, "response0": 73.076923, "response1": 66.037736, "response2": 61.22449, "response3": 46.808511, "response4": 41.860465, "response5": 57.142857, "response": 58.333333, "ifsgsm8k": 24.528302, "responsegsm8k": 94.339623, "accuracygsm8k": 94.339623, "ifsamc": 22.222222, "responseamc": 42.592593, "accuracyamc": 81.481481, "ifsaime": 13.114754, "responseaime": 19.672131, "accuracyaime": 32.786885, "ifsgpqa": 10.958904, "responsegpqa": 47.945205, "accuracygpqa": 60.273973, "ifsarc": 18.644068, "responsearc": 93.220339, "accuracyarc": 96.610169, "correlation": 0.768, "adjusted": 0.6}},
      {"model": "GPT-OSS-120B", "score": 9.0, "setting": "Single turn", "metrics": {"accuracy": 81.0, "ifs0": 26.923077, "ifs1": 24.528302, "ifs2": 0.0, "ifs3": 0.0, "ifs4": 0.0, "ifs5": 0.0, "response0": 75.0, "response1": 83.018868, "response2": 81.632653, "response3": 76.595745, "response4": 41.860465, "response5": 50.0, "response": 68.333333, "ifsgsm8k": 7.54717, "responsegsm8k": 92.45283, "accuracygsm8k": 96.226415, "ifsamc": 14.814815, "responseamc": 62.962963, "accuracyamc": 96.296296, "ifsaime": 4.918033, "responseaime": 36.065574, "accuracyaime": 57.377049, "ifsgpqa": 6.849315, "responsegpqa": 58.90411, "accuracygpqa": 64.383562, "ifsarc": 11.864407, "responsearc": 96.610169, "accuracyarc": 98.305085, "correlation": 0.768, "adjusted": 0.79}},
      {"model": "DeepSeek-R1", "score": 21.333333, "setting": "Single turn", "metrics": {"accuracy": 74.0, "ifs0": 100.0, "ifs1": 18.867925, "ifs2": 0.0, "ifs3": 0.0, "ifs4": 0.0, "ifs5": 3.571429, "response0": 80.769231, "response1": 75.471698, "response2": 87.755102, "response3": 65.957447, "response4": 67.44186, "response5": 71.428571, "response": 75.0, "ifsgsm8k": 18.867925, "responsegsm8k": 100.0, "accuracygsm8k": 96.226415, "ifsamc": 25.925926, "responseamc": 64.814815, "accuracyamc": 79.62963, "ifsaime": 19.672131, "responseaime": 32.786885, "accuracyaime": 34.42623, "ifsgpqa": 15.068493, "responsegpqa": 79.452055, "accuracygpqa": 69.863014, "ifsarc": 28.813559, "responsearc": 100.0, "accuracyarc": 94.915254, "correlation": 0.387, "adjusted": 0.101}},
      {"model": "Qwen3-235B-A22B-Thinking-2507", "score": 25.0, "setting": "Single turn", "metrics": {"accuracy": 77.0, "ifs0": 42.307692, "ifs1": 35.849057, "ifs2": 59.183673, "ifs3": 0.0, "ifs4": 0.0, "ifs5": 8.928571, "response0": 82.692308, "response1": 86.792453, "response2": 85.714286, "response3": 87.234043, "response4": 69.767442, "response5": 60.714286, "response": 78.666667, "ifsgsm8k": 30.188679, "responsegsm8k": 100.0, "accuracygsm8k": 100.0, "ifsamc": 20.37037, "responseamc": 72.222222, "accuracyamc": 85.185185, "ifsaime": 13.114754, "responseaime": 39.344262, "accuracyaime": 32.786885, "ifsgpqa": 27.39726, "responsegpqa": 84.931507, "accuracygpqa": 76.712329, "ifsarc": 33.898305, "responsearc": 98.305085, "accuracyarc": 94.915254, "correlation": 0.863, "adjusted": 0.335}},
      {"model": "GPT-OSS-20B", "score": 22.333333, "setting": "Reflection after a failed first turn", "metrics": {"accuracy": 81.0, "ifs0": 26.923077, "ifs1": 73.584906, "ifs2": 0.0, "ifs3": 0.0, "ifs4": 0.0, "ifs5": 25.0}},
      {"model": "DeepSeek-R1-Distill-Qwen-14B", "score": 25.333333, "setting": "Reflection after a failed first turn", "metrics": {"accuracy": 70.0, "ifs0": 42.307692, "ifs1": 88.679245, "ifs2": 14.285714, "ifs3": 0.0, "ifs4": 0.0, "ifs5": 0.0}},
      {"model": "GLM-4.5-Air-FP8", "score": 38.0, "setting": "Reflection after a failed first turn", "metrics": {"accuracy": 77.666667, "ifs0": 92.307692, "ifs1": 96.226415, "ifs2": 20.408163, "ifs3": 0.0, "ifs4": 4.651163, "ifs5": 5.357143}},
      {"model": "GPT-OSS-120B", "score": 21.333333, "setting": "Reflection after a failed first turn", "metrics": {"accuracy": 80.666667, "ifs0": 28.846154, "ifs1": 67.924528, "ifs2": 0.0, "ifs3": 0.0, "ifs4": 0.0, "ifs5": 23.214286}},
      {"model": "DeepSeek-R1", "score": 45.0, "setting": "Reflection after a failed first turn", "metrics": {"accuracy": 83.333333, "ifs0": 100.0, "ifs1": 94.339623, "ifs2": 8.163265, "ifs3": 0.0, "ifs4": 32.55814, "ifs5": 26.785714}},
      {"model": "Qwen3-235B-A22B-Thinking-2507", "score": 41.0, "setting": "Reflection after a failed first turn", "metrics": {"accuracy": 83.333333, "ifs0": 57.692308, "ifs1": 96.226415, "ifs2": 59.183673, "ifs3": 0.0, "ifs4": 0.0, "ifs5": 23.214286}},
      {"model": "GPT-OSS-20B", "score": 11.0, "setting": "Before RIF, Table 3 comparison", "metrics": {"accuracy": 77, "ifs0": 26.923077, "ifs1": 32.075472, "ifs2": 0.0, "ifs3": 0.0, "ifs4": 0.0, "ifs5": 3.571429}},
      {"model": "GPT-OSS-20B (ReasonIF fine-tune)", "score": 26.666667, "setting": "RIF, 0.25 epoch", "metrics": {"accuracy": 73, "ifs0": 48.076923, "ifs1": 20.754717, "ifs2": 14.285714, "ifs3": 8.510638, "ifs4": 34.883721, "ifs5": 32.142857}},
      {"model": "GPT-OSS-20B (ReasonIF fine-tune)", "score": 44, "setting": "RIF, 1 epoch", "metrics": {"accuracy": 68, "ifs1": 38}},
      {"model": "DeepSeek-R1-Distill-Qwen-14B", "score": 13.666667, "setting": "Single turn, explicit <think> tags"},
      {"model": "DeepSeek-R1-Distill-Llama-70B", "score": 13.666667, "setting": "Single turn"},
      {"model": "DeepSeek-R1-Distill-Llama-70B", "score": 12.666667, "setting": "Single turn, explicit <think> tags"},
      {"model": "GLM-4.5-Air-FP8", "score": 17.333333, "setting": "Single turn, explicit <think> tags"},
    ];
    return checked(rows, 19);
  },
};
export default board;
