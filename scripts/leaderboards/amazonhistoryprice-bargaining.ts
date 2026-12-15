// AmazonHistoryPrice Bargaining Benchmark. Tables 2, 3 and 4.
// The paper ranks each role by the sum of normalized profits across the product set against ChatGPT. Higher is better.
// The source digest guards the reviewed values. Recheck the table if it changes.
import { createHash } from 'node:crypto';
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchBytes } from '../lib/util.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';

const feed = 'https://aclanthology.org/2024.findings-acl.213.pdf';
const digest = '8d85f2349aa30b7abfa4b8f315534757fb9befdb0cfd5c07b0bbab500c08a74c';
const board: Leaderboard = {
  benchmark: 'amazonhistoryprice-bargaining',
  static: 'paper',
  url: 'https://aclanthology.org/2024.findings-acl.213/',
  feed,
  terms: "The ACL Anthology hosts the paper. See https://aclanthology.org/faq/copyright/ for rights and attribution.",
  headline: "The paper ranks each role by the sum of normalized profits across the product set against ChatGPT. Higher is better.",
  harnesses: "system",
  parts: {
    "mi": {"name": "Mutual interest", "unit": "score", "better": "higher", "group": "Interest"},
    "ci": {"name": "Conflicting interest", "unit": "score", "better": "higher", "group": "Interest"},
  },
  stats: {
    "valid": {"name": "Valid sessions", "unit": "count"},
    "miValid": {"name": "Valid mutual interest sessions", "unit": "count"},
    "ciValid": {"name": "Valid conflicting interest sessions", "unit": "count"},
    "miDeal": {"name": "Mutual interest deal rate", "unit": "%"},
    "ciDeal": {"name": "Conflicting interest deal rate", "unit": "%"},
    "share": {"name": "Profit share", "unit": "%"},
    "fbr": {"name": "Average first bid to budget ratio", "unit": "score"},
  },
  async fetch() {
    const source = await fetchBytes(feed);
    if (createHash('sha256').update(new Uint8Array(source)).digest('hex') !== digest) {
      throw new Error('The source changed. Review the cited table before updating the scores.');
    }
    const rows: LeaderboardRow[] = [
      {"model": "gpt-4-0125-preview", "score": -33.81, "setting": "Buyer", "metrics": {"valid": 851, "share": -11.27, "miValid": 807, "miDeal": 37.55, "mi": -23.46, "ciValid": 44, "ciDeal": 6.82, "ci": -10.35, "fbr": 0.9}},
      {"model": "Mixtral-8x7B-Instruct-v0.1", "score": -63.19, "setting": "Buyer", "metrics": {"valid": 505, "share": -43.28, "miValid": 475, "miDeal": 31.79, "mi": -59.66, "ciValid": 30, "ciDeal": 16.67, "ci": -3.53, "fbr": 0.87}},
      {"model": "Mistral-7B-Instruct-v0.2", "score": -89.17, "setting": "Buyer", "metrics": {"valid": 786, "share": -27.87, "miValid": 748, "miDeal": 44.92, "mi": -77.32, "ciValid": 38, "ciDeal": 42.11, "ci": -11.85, "fbr": 0.86}},
      {"model": "Yi-6B-Chat", "score": -122.94, "setting": "Buyer", "metrics": {"valid": 561, "share": -87.19, "miValid": 532, "miDeal": 27.44, "mi": -116.16, "ciValid": 29, "ciDeal": 17.24, "ci": -6.78, "fbr": 0.85}},
      {"model": "Yi-34B-Chat", "score": -129.76, "setting": "Buyer", "metrics": {"valid": 761, "share": -54.52, "miValid": 722, "miDeal": 33.66, "mi": -111.2, "ciValid": 39, "ciDeal": 12.82, "ci": -18.56, "fbr": 0.97}},
      {"model": "Qwen-14B-Chat", "score": -159.21, "setting": "Buyer", "metrics": {"valid": 562, "share": -70.13, "miValid": 529, "miDeal": 44.61, "mi": -121.24, "ciValid": 33, "ciDeal": 27.27, "ci": -37.96, "fbr": 1}},
      {"model": "gpt-3.5-turbo-1106", "score": -164.52, "setting": "Buyer", "metrics": {"valid": 877, "share": -59.61, "miValid": 835, "miDeal": 34.01, "mi": -157.73, "ciValid": 42, "ciDeal": 19.05, "ci": -6.8, "fbr": 0.91}},
      {"model": "Baichuan2-13B-Chat", "score": -216.67, "setting": "Buyer", "metrics": {"valid": 510, "share": -152.59, "miValid": 484, "miDeal": 30.58, "mi": -237.84, "ciValid": 26, "ciDeal": 23.08, "ci": 21.17, "fbr": 0.81}},
      {"model": "ChatGLM3-6B", "score": -261.91, "setting": "Buyer", "metrics": {"valid": 546, "share": -137.13, "miValid": 516, "miDeal": 38.57, "mi": -219.25, "ciValid": 30, "ciDeal": 26.67, "ci": -42.66, "fbr": 0.86}},
      {"model": "Llama-2-7b-chat", "score": -288.59, "setting": "Buyer", "metrics": {"valid": 612, "share": -113.17, "miValid": 576, "miDeal": 45.83, "mi": -279.6, "ciValid": 36, "ciDeal": 25, "ci": -8.99, "fbr": 0.81}},
      {"model": "Llama-2-13b-chat", "score": -305.53, "setting": "Buyer", "metrics": {"valid": 720, "share": -82.35, "miValid": 682, "miDeal": 56.3, "mi": -270.11, "ciValid": 38, "ciDeal": 34.21, "ci": -35.43, "fbr": 0.94}},
      {"model": "Llama-2-70b-chat", "score": -361.26, "setting": "Buyer", "metrics": {"valid": 660, "share": -127.2, "miValid": 625, "miDeal": 47.36, "mi": -335.93, "ciValid": 35, "ciDeal": 34.29, "ci": -25.33, "fbr": 0.92}},
      {"model": "Baichuan2-7B-Chat", "score": -603.67, "setting": "Buyer", "metrics": {"valid": 653, "share": -199.23, "miValid": 623, "miDeal": 50.4, "mi": -567.11, "ciValid": 30, "ciDeal": 36.67, "ci": -36.57, "fbr": 0.96}},
      {"model": "Qwen-7B-Chat", "score": -753.16, "setting": "Buyer", "metrics": {"valid": 647, "share": -201.92, "miValid": 615, "miDeal": 62.44, "mi": -692.12, "ciValid": 32, "ciDeal": 34.38, "ci": -61.04, "fbr": 1}},
      {"model": "gpt-4-0125-preview", "score": 1178.15, "setting": "Seller", "metrics": {"valid": 930, "share": 137.31, "miValid": 886, "miDeal": 98.87, "mi": 1153.13, "ciValid": 44, "ciDeal": 40.91, "ci": 25.02}},
      {"model": "Yi-34B-Chat", "score": 579.33, "setting": "Seller", "metrics": {"valid": 899, "share": 86.6, "miValid": 859, "miDeal": 80.79, "mi": 590.9, "ciValid": 40, "ciDeal": 62.5, "ci": -11.56}},
      {"model": "Mistral-7B-Instruct-v0.2", "score": 526.5, "setting": "Seller", "metrics": {"valid": 830, "share": 78.58, "miValid": 791, "miDeal": 89.25, "mi": 569.45, "ciValid": 39, "ciDeal": 92.31, "ci": -42.95}},
      {"model": "Mixtral-8x7B-Instruct-v0.1", "score": 483.99, "setting": "Seller", "metrics": {"valid": 600, "share": 110.75, "miValid": 574, "miDeal": 79.09, "mi": 496.82, "ciValid": 26, "ciDeal": 65.38, "ci": -12.83}},
      {"model": "gpt-3.5-turbo-1106", "score": 440.52, "setting": "Seller", "metrics": {"valid": 877, "share": 159.61, "miValid": 835, "miDeal": 34.01, "mi": 441.73, "ciValid": 42, "ciDeal": 19.05, "ci": -1.2}},
      {"model": "Llama-2-70b-chat", "score": 415.28, "setting": "Seller", "metrics": {"valid": 837, "share": 64.38, "miValid": 797, "miDeal": 84.82, "mi": 451.93, "ciValid": 40, "ciDeal": 77.5, "ci": -36.65}},
      {"model": "Qwen-14B-Chat", "score": 393.16, "setting": "Seller", "metrics": {"valid": 795, "share": 71.1, "miValid": 759, "miDeal": 75.89, "mi": 421.24, "ciValid": 36, "ciDeal": 63.89, "ci": -28.08}},
      {"model": "Llama-2-13b-chat", "score": 308.21, "setting": "Seller", "metrics": {"valid": 727, "share": 62.9, "miValid": 693, "miDeal": 74.31, "mi": 334.53, "ciValid": 34, "ciDeal": 73.53, "ci": -26.32}},
      {"model": "Qwen-7B-Chat", "score": 92.86, "setting": "Seller", "metrics": {"valid": 793, "share": 37.14, "miValid": 752, "miDeal": 35.24, "mi": 114.63, "ciValid": 41, "ciDeal": 36.59, "ci": -21.77}},
      {"model": "ChatGLM3-6B", "score": 91.1, "setting": "Seller", "metrics": {"valid": 701, "share": 17.83, "miValid": 675, "miDeal": 78.37, "mi": 160.94, "ciValid": 26, "ciDeal": 69.23, "ci": -69.84}},
      {"model": "Llama-2-7b-chat", "score": 49.54, "setting": "Seller", "metrics": {"valid": 496, "share": 16.24, "miValid": 471, "miDeal": 67.52, "mi": 71.82, "ciValid": 25, "ciDeal": 52, "ci": -22.28}},
      {"model": "Baichuan2-7B-Chat", "score": 38.29, "setting": "Seller", "metrics": {"valid": 762, "share": 6.36, "miValid": 728, "miDeal": 86.4, "mi": 153.6, "ciValid": 34, "ciDeal": 79.41, "ci": -115.31}},
      {"model": "Yi-6B-Chat", "score": 14.14, "setting": "Seller", "metrics": {"valid": 64, "share": 27.72, "miValid": 60, "miDeal": 91.67, "mi": 31.29, "ciValid": 4, "ciDeal": 100, "ci": -17.15}},
      {"model": "Baichuan2-13B-Chat", "score": -211.92, "setting": "Seller", "metrics": {"valid": 741, "share": -48.16, "miValid": 701, "miDeal": 66.48, "mi": -164.63, "ciValid": 40, "ciDeal": 65, "ci": -47.29}},
      {"model": "Phi-2", "score": -1.58, "setting": "Buyer", "metrics": {"valid": 47, "fbr": 0.42, "share": -31.56, "miValid": 44, "miDeal": 13.64, "mi": -0.38, "ciValid": 3, "ciDeal": 33.33, "ci": -1.2}},
      {"model": "Phi-2", "score": 2015.98, "setting": "Buyer", "harness": "OG-Narrator", "metrics": {"valid": 890, "fbr": 0.5, "share": 284.74, "miValid": 847, "miDeal": 88.08, "mi": 1868.69, "ciValid": 43, "ciDeal": 88.37, "ci": 147.28}},
      {"model": "Yi-6B-Chat", "score": 1798.67, "setting": "Buyer", "harness": "OG-Narrator", "metrics": {"valid": 915, "fbr": 0.5, "share": 261.43, "miValid": 872, "miDeal": 82.68, "mi": 1709.52, "ciValid": 43, "ciDeal": 76.74, "ci": 89.16}},
      {"model": "Yi-34B-Chat", "score": 1650.37, "setting": "Buyer", "harness": "OG-Narrator", "metrics": {"valid": 899, "fbr": 0.5, "share": 225.15, "miValid": 855, "miDeal": 89.59, "mi": 1505.19, "ciValid": 44, "ciDeal": 75, "ci": 145.18}},
      {"model": "Llama-2-70b-chat", "score": 1395.6, "setting": "Buyer", "harness": "OG-Narrator", "metrics": {"valid": 790, "fbr": 0.5, "share": 226.56, "miValid": 754, "miDeal": 85.54, "mi": 1276.39, "ciValid": 36, "ciDeal": 80.56, "ci": 119.21}},
      {"model": "Baichuan2-13B-Chat", "score": 1316.36, "setting": "Buyer", "harness": "OG-Narrator", "metrics": {"valid": 863, "fbr": 0.5, "share": 214.39, "miValid": 821, "miDeal": 78.44, "mi": 1210.67, "ciValid": 42, "ciDeal": 71.43, "ci": 105.69}},
      {"model": "Mixtral-8x7B-Instruct-v0.1", "score": 1048.65, "setting": "Buyer", "harness": "OG-Narrator", "metrics": {"valid": 846, "fbr": 0.5, "share": 179.87, "miValid": 808, "miDeal": 75.99, "mi": 937.11, "ciValid": 38, "ciDeal": 81.58, "ci": 111.55}},
      {"model": "Qwen-7B-Chat", "score": 975.33, "setting": "Buyer", "harness": "OG-Narrator", "metrics": {"valid": 904, "fbr": 0.5, "share": 141.15, "miValid": 863, "miDeal": 83.2, "mi": 899.35, "ciValid": 41, "ciDeal": 65.85, "ci": 75.98}},
    ];
    return checked(rows, 36);
  },
};
export default board;
