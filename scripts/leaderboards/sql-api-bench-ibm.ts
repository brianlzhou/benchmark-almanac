// SQL-API-Bench. Figure 2, Table 1 and sections 3 to 5.
// We average execution accuracy on Benchmarks I and II equally. For Benchmark I we first average the six API replacement rates from 0% to 100%. Returned rows must match, but extra columns are allowed.
// The source digest guards the reviewed values. Recheck the table if it changes.
import { createHash } from 'node:crypto';
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchBytes } from '../lib/util.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';

const feed = 'https://aclanthology.org/2025.emnlp-industry.123.pdf';
const digest = 'eb5604e4135a22eecedf00b44afe51eb4503010b9470210f9ebf6d618ddf2f20';
const board: Leaderboard = {
  benchmark: 'sql-api-bench-ibm',
  static: 'paper',
  url: 'https://aclanthology.org/2025.emnlp-industry.123/',
  feed,
  terms: "The ACL Anthology hosts the paper. See https://aclanthology.org/faq/copyright/ for rights and attribution.",
  headline: "We average execution accuracy on Benchmarks I and II equally. For Benchmark I we first average the six API replacement rates from 0% to 100%. Returned rows must match, but extra columns are allowed.",
  harnesses: "system",
  aliases: {
    "Mistral-Large-Instruct-2407": "mistral-large-2-jul-2024",
  },
  parts: {
    "i": {"name": "Benchmark I", "unit": "%", "better": "higher"},
    "ii": {"name": "Benchmark II", "unit": "%", "better": "higher"},
    "api0": {"name": "0% API tables", "unit": "%", "better": "higher", "group": "Benchmark I"},
    "api20": {"name": "20% API tables", "unit": "%", "better": "higher", "group": "Benchmark I"},
    "api40": {"name": "40% API tables", "unit": "%", "better": "higher", "group": "Benchmark I"},
    "api60": {"name": "60% API tables", "unit": "%", "better": "higher", "group": "Benchmark I"},
    "api80": {"name": "80% API tables", "unit": "%", "better": "higher", "group": "Benchmark I"},
    "api100": {"name": "100% API tables", "unit": "%", "better": "higher", "group": "Benchmark I"},
  },
  stats: {
    "secondsII": {"name": "Benchmark II, time per question", "unit": "seconds", "better": "lower"},
  },
  async fetch() {
    const source = await fetchBytes(feed);
    if (createHash('sha256').update(new Uint8Array(source)).digest('hex') !== digest) {
      throw new Error('The source changed. Review the cited table before updating the scores.');
    }
    const rows: LeaderboardRow[] = [
      {"model": "Mistral-Large-Instruct-2407", "score": 37.383333, "setting": "ReAct with SQLDatabaseToolkit and xLAM", "harness": "Agentic", "models": ["Mistral-Large-Instruct-2407", "xLAM (checkpoint unspecified)"], "metrics": {"api0": 62.1, "api20": 59.6, "api40": 41.6, "api60": 29.6, "api80": 25.7, "api100": 15.8, "i": 39.066667, "ii": 35.7, "secondsII": 37.81}},
      {"model": "Mistral-Large-Instruct-2407", "score": 61.841667, "setting": "Python program generation", "harness": "Imperative", "metrics": {"api0": 81.6, "api20": 69.6, "api40": 56.1, "api60": 51.5, "api80": 54.1, "api100": 60.8, "i": 62.283333, "ii": 61.4, "secondsII": 15.56}},
      {"model": "Mistral-Large-Instruct-2407", "score": 65.925, "setting": "siwarex, SQL rewriting with virtual tables", "harness": "Declarative", "metrics": {"api0": 73.5, "api20": 73.2, "api40": 70, "api60": 65.2, "api80": 64.1, "api100": 61.7, "i": 67.95, "ii": 63.9, "secondsII": 16.5}},
    ];
    return checked(rows, 3);
  },
};
export default board;
