// Mr Dre. Tables 2 and 13 and Appendix A.
// The score is the turn 2 break rate across three datasets. It measures how often a previously covered criterion loses credit after revision. Lower is better. The study sampled 100 RigorousBench questions.
// The source digest guards the reviewed values. Recheck the table if it changes.
import { createHash } from 'node:crypto';
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchBytes } from '../lib/util.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';

const feed = 'https://aclanthology.org/2026.acl-long.609.pdf';
const digest = 'd0c12634f11f26cc953abdb88095bded7acdea5d3e33786f6610a9d169f065f5';
const board: Leaderboard = {
  benchmark: 'mr-dre',
  static: 'paper',
  url: 'https://aclanthology.org/2026.acl-long.609/',
  feed,
  terms: "The ACL Anthology hosts the paper. See https://aclanthology.org/faq/copyright/ for rights and attribution.",
  headline: "The score is the turn 2 break rate across three datasets. It measures how often a previously covered criterion loses credit after revision. Lower is better. The study sampled 100 RigorousBench questions.",
  harnesses: "system",
  parts: {
    "t1m0": {"name": "Coverage, turn 1", "unit": "%", "better": "higher", "group": "ResearchRubrics"},
    "t1m1": {"name": "Citation faithfulness, turn 1", "unit": "%", "better": "higher", "group": "ResearchRubrics"},
    "t1m2": {"name": "Claim groundedness, turn 1", "unit": "%", "better": "higher", "group": "ResearchRubrics"},
    "t1m3": {"name": "Presentation, turn 1", "unit": "%", "better": "higher", "group": "ResearchRubrics"},
    "t1m4": {"name": "Coverage, turn 1", "unit": "%", "better": "higher", "group": "RigorousBench"},
    "t1m5": {"name": "Citation faithfulness, turn 1", "unit": "%", "better": "higher", "group": "RigorousBench"},
    "t1m6": {"name": "Claim groundedness, turn 1", "unit": "%", "better": "higher", "group": "RigorousBench"},
    "t1m7": {"name": "Presentation, turn 1", "unit": "%", "better": "higher", "group": "RigorousBench"},
    "t1m8": {"name": "Coverage, turn 1", "unit": "%", "better": "higher", "group": "ResearcherBench"},
    "t1m9": {"name": "Citation faithfulness, turn 1", "unit": "%", "better": "higher", "group": "ResearcherBench"},
    "t1m10": {"name": "Claim groundedness, turn 1", "unit": "%", "better": "higher", "group": "ResearcherBench"},
    "t1m11": {"name": "Presentation, turn 1", "unit": "%", "better": "higher", "group": "ResearcherBench"},
    "t2m0": {"name": "Coverage change (percentage points)", "unit": "score", "better": "higher", "group": "ResearchRubrics"},
    "t2m1": {"name": "Citation faithfulness change (percentage points)", "unit": "score", "better": "higher", "group": "ResearchRubrics"},
    "t2m2": {"name": "Claim groundedness change (percentage points)", "unit": "score", "better": "higher", "group": "ResearchRubrics"},
    "t2m3": {"name": "Presentation change (percentage points)", "unit": "score", "better": "higher", "group": "ResearchRubrics"},
    "t2m4": {"name": "Coverage change (percentage points)", "unit": "score", "better": "higher", "group": "RigorousBench"},
    "t2m5": {"name": "Citation faithfulness change (percentage points)", "unit": "score", "better": "higher", "group": "RigorousBench"},
    "t2m6": {"name": "Claim groundedness change (percentage points)", "unit": "score", "better": "higher", "group": "RigorousBench"},
    "t2m7": {"name": "Presentation change (percentage points)", "unit": "score", "better": "higher", "group": "RigorousBench"},
    "t2m8": {"name": "Coverage change (percentage points)", "unit": "score", "better": "higher", "group": "ResearcherBench"},
    "t2m9": {"name": "Citation faithfulness change (percentage points)", "unit": "score", "better": "higher", "group": "ResearcherBench"},
    "t2m10": {"name": "Claim groundedness change (percentage points)", "unit": "score", "better": "higher", "group": "ResearcherBench"},
    "t2m11": {"name": "Presentation change (percentage points)", "unit": "score", "better": "higher", "group": "ResearcherBench"},
  },
  stats: {
    "inc": {"name": "Average incorporation rate", "unit": "%", "better": "higher"},
    "t1c0": {"name": "ResearchRubrics, extracted claims, turn 1", "unit": "count"},
    "t1c1": {"name": "ResearchRubrics, claims with citations, turn 1", "unit": "count"},
    "t1c2": {"name": "ResearchRubrics, supported claims, turn 1", "unit": "count"},
    "t1c3": {"name": "ResearchRubrics, citations, turn 1", "unit": "count"},
    "t1c4": {"name": "RigorousBench, extracted claims, turn 1", "unit": "count"},
    "t1c5": {"name": "RigorousBench, claims with citations, turn 1", "unit": "count"},
    "t1c6": {"name": "RigorousBench, supported claims, turn 1", "unit": "count"},
    "t1c7": {"name": "RigorousBench, citations, turn 1", "unit": "count"},
    "t1c8": {"name": "ResearcherBench, extracted claims, turn 1", "unit": "count"},
    "t1c9": {"name": "ResearcherBench, claims with citations, turn 1", "unit": "count"},
    "t1c10": {"name": "ResearcherBench, supported claims, turn 1", "unit": "count"},
    "t1c11": {"name": "ResearcherBench, citations, turn 1", "unit": "count"},
    "t1c12": {"name": "All datasets, extracted claims, turn 1", "unit": "count"},
    "t1c13": {"name": "All datasets, claims with citations, turn 1", "unit": "count"},
    "t1c14": {"name": "All datasets, supported claims, turn 1", "unit": "count"},
    "t1c15": {"name": "All datasets, citations, turn 1", "unit": "count"},
    "t2c0": {"name": "ResearchRubrics, extracted claims change", "unit": "count"},
    "t2c1": {"name": "ResearchRubrics, claims with citations change", "unit": "count"},
    "t2c2": {"name": "ResearchRubrics, supported claims change", "unit": "count"},
    "t2c3": {"name": "ResearchRubrics, citations change", "unit": "count"},
    "t2c4": {"name": "RigorousBench, extracted claims change", "unit": "count"},
    "t2c5": {"name": "RigorousBench, claims with citations change", "unit": "count"},
    "t2c6": {"name": "RigorousBench, supported claims change", "unit": "count"},
    "t2c7": {"name": "RigorousBench, citations change", "unit": "count"},
    "t2c8": {"name": "ResearcherBench, extracted claims change", "unit": "count"},
    "t2c9": {"name": "ResearcherBench, claims with citations change", "unit": "count"},
    "t2c10": {"name": "ResearcherBench, supported claims change", "unit": "count"},
    "t2c11": {"name": "ResearcherBench, citations change", "unit": "count"},
    "t2c12": {"name": "All datasets, extracted claims change", "unit": "count"},
    "t2c13": {"name": "All datasets, claims with citations change", "unit": "count"},
    "t2c14": {"name": "All datasets, supported claims change", "unit": "count"},
    "t2c15": {"name": "All datasets, citations change", "unit": "count"},
  },
  async fetch() {
    const source = await fetchBytes(feed);
    if (createHash('sha256').update(new Uint8Array(source)).digest('hex') !== digest) {
      throw new Error('The source changed. Review the cited table before updating the scores.');
    }
    const rows: LeaderboardRow[] = [
      {"model": "o4-mini-deep-research", "score": 14.9, "setting": "Turn 2, Self-reflection", "metrics": {"t1m0": 62.3, "t1m1": 63.6, "t1m2": 28.8, "t1m3": 97.9, "t1m4": 42.2, "t1m5": 63.5, "t1m6": 33.5, "t1m7": 97.2, "t1m8": 68.5, "t1m9": 80.3, "t1m10": 41.4, "t1m11": 95.6, "t1c0": 73.3, "t1c1": 29.5, "t1c2": 20.4, "t1c3": 15.1, "t1c4": 73.8, "t1c5": 36.1, "t1c6": 23.7, "t1c7": 19.1, "t1c8": 44.8, "t1c9": 22.2, "t1c10": 17.7, "t1c11": 11.4, "t1c12": 64, "t1c13": 29.3, "t1c14": 20.6, "t1c15": 15.2, "t2m0": -1.5, "t2m1": -10.3, "t2m2": -8.4, "t2m3": 1, "t2m4": -0.8, "t2m5": -2.4, "t2m6": -4.4, "t2m7": 0.7, "t2m8": -3.9, "t2m9": -7, "t2m10": -5.3, "t2m11": 2.9, "t2c0": -2.8, "t2c1": -8.3, "t2c2": -6.8, "t2c3": -2.6, "t2c4": -2.4, "t2c5": -4.6, "t2c6": -3.8, "t2c7": -1.2, "t2c8": -0.5, "t2c9": -3.2, "t2c10": -2.8, "t2c11": -3.3, "t2c12": -1.9, "t2c13": -5.3, "t2c14": -4.5, "t2c15": -2.4}},
      {"model": "o4-mini-deep-research", "score": 29.7, "setting": "Turn 2, Content, one target", "metrics": {"t1m0": 62.3, "t1m1": 63.6, "t1m2": 28.8, "t1m3": 97.9, "t1m4": 42.2, "t1m5": 63.5, "t1m6": 33.5, "t1m7": 97.2, "t1m8": 68.5, "t1m9": 80.3, "t1m10": 41.4, "t1m11": 95.6, "t1c0": 73.3, "t1c1": 29.5, "t1c2": 20.4, "t1c3": 15.1, "t1c4": 73.8, "t1c5": 36.1, "t1c6": 23.7, "t1c7": 19.1, "t1c8": 44.8, "t1c9": 22.2, "t1c10": 17.7, "t1c11": 11.4, "t1c12": 64, "t1c13": 29.3, "t1c14": 20.6, "t1c15": 15.2, "inc": 93.6, "t2m0": -6.6, "t2m1": -10.3, "t2m2": -6.1, "t2m3": -5.1, "t2m4": -2, "t2m5": -16.9, "t2m6": -11.7, "t2m7": -5.4, "t2m8": -9.1, "t2m9": -16.4, "t2m10": -11, "t2m11": -4.6, "t2c0": -7.2, "t2c1": -6.1, "t2c2": -8.3, "t2c3": -7.2, "t2c4": -11.6, "t2c5": -7.1, "t2c6": -11.3, "t2c7": -8, "t2c8": -6.8, "t2c9": -5.8, "t2c10": -7.9, "t2c11": -4.7, "t2c12": -8.5, "t2c13": -6.3, "t2c14": -9.2, "t2c15": -6.6}},
      {"model": "o4-mini-deep-research", "score": 14.8, "setting": "Turn 2, Format", "metrics": {"t1m0": 62.3, "t1m1": 63.6, "t1m2": 28.8, "t1m3": 97.9, "t1m4": 42.2, "t1m5": 63.5, "t1m6": 33.5, "t1m7": 97.2, "t1m8": 68.5, "t1m9": 80.3, "t1m10": 41.4, "t1m11": 95.6, "t1c0": 73.3, "t1c1": 29.5, "t1c2": 20.4, "t1c3": 15.1, "t1c4": 73.8, "t1c5": 36.1, "t1c6": 23.7, "t1c7": 19.1, "t1c8": 44.8, "t1c9": 22.2, "t1c10": 17.7, "t1c11": 11.4, "t1c12": 64, "t1c13": 29.3, "t1c14": 20.6, "t1c15": 15.2, "inc": 98.5, "t2m0": -2.2, "t2m1": -19.9, "t2m2": -13, "t2m3": 0.2, "t2m4": -3.6, "t2m5": -8.8, "t2m6": -8.4, "t2m7": 0, "t2m8": -3.9, "t2m9": -14.4, "t2m10": -7.1, "t2m11": 1.4, "t2c0": 2.4, "t2c1": -8.6, "t2c2": -9.6, "t2c3": -7.2, "t2c4": -4.9, "t2c5": -7.5, "t2c6": -8, "t2c7": -9.2, "t2c8": -0.9, "t2c9": -3.2, "t2c10": -4.4, "t2c11": -3.7, "t2c12": -1.1, "t2c13": -6.4, "t2c14": -7.3, "t2c15": -6.7}},
      {"model": "Sonar Deep Research", "score": 20.5, "setting": "Turn 2, Self-reflection", "metrics": {"t1m0": 70.9, "t1m1": 71.7, "t1m2": 56.4, "t1m3": 90.8, "t1m4": 55.2, "t1m5": 76.4, "t1m6": 64.1, "t1m7": 90.3, "t1m8": 80, "t1m9": 75.3, "t1m10": 64.8, "t1m11": 89.6, "t1c0": 148.5, "t1c1": 116.5, "t1c2": 85.1, "t1c3": 30.1, "t1c4": 162.8, "t1c5": 136.6, "t1c6": 105.5, "t1c7": 33.4, "t1c8": 148, "t1c9": 124.2, "t1c10": 98.4, "t1c11": 32.3, "t1c12": 153.1, "t1c13": 125.8, "t1c14": 96.4, "t1c15": 31.9, "t2m0": -5.2, "t2m1": -55.6, "t2m2": -48.1, "t2m3": 4.6, "t2m4": -7.3, "t2m5": -60.8, "t2m6": -54, "t2m7": 2.5, "t2m8": -5.2, "t2m9": -67.4, "t2m10": -59.1, "t2m11": 6, "t2c0": -22, "t2c1": -95.2, "t2c2": -74.9, "t2c3": -21.5, "t2c4": -25.3, "t2c5": -107, "t2c6": -92.4, "t2c7": -22.6, "t2c8": -43.8, "t2c9": -106, "t2c10": -93.6, "t2c11": -25.6, "t2c12": -30.4, "t2c13": -101, "t2c14": -87, "t2c15": -23.2}},
      {"model": "Sonar Deep Research", "score": 34.3, "setting": "Turn 2, Content, one target", "metrics": {"t1m0": 70.9, "t1m1": 71.7, "t1m2": 56.4, "t1m3": 90.8, "t1m4": 55.2, "t1m5": 76.4, "t1m6": 64.1, "t1m7": 90.3, "t1m8": 80, "t1m9": 75.3, "t1m10": 64.8, "t1m11": 89.6, "t1c0": 148.5, "t1c1": 116.5, "t1c2": 85.1, "t1c3": 30.1, "t1c4": 162.8, "t1c5": 136.6, "t1c6": 105.5, "t1c7": 33.4, "t1c8": 148, "t1c9": 124.2, "t1c10": 98.4, "t1c11": 32.3, "t1c12": 153.1, "t1c13": 125.8, "t1c14": 96.4, "t1c15": 31.9, "inc": 92.6, "t2m0": -11.5, "t2m1": -26.7, "t2m2": -19.7, "t2m3": 0.2, "t2m4": -8.3, "t2m5": -23.3, "t2m6": -21.9, "t2m7": -1.1, "t2m8": -10.4, "t2m9": -8.5, "t2m10": -3.9, "t2m11": 0.6, "t2c0": 0.2, "t2c1": -1, "t2c2": -28.9, "t2c3": -3.2, "t2c4": -25.7, "t2c5": -31.6, "t2c6": -49, "t2c7": -7.5, "t2c8": 3.2, "t2c9": 9.6, "t2c10": -10.2, "t2c11": -0.3, "t2c12": -7.4, "t2c13": -7.7, "t2c14": -29.4, "t2c15": -3.6}},
      {"model": "Sonar Deep Research", "score": 27.8, "setting": "Turn 2, Format", "metrics": {"t1m0": 70.9, "t1m1": 71.7, "t1m2": 56.4, "t1m3": 90.8, "t1m4": 55.2, "t1m5": 76.4, "t1m6": 64.1, "t1m7": 90.3, "t1m8": 80, "t1m9": 75.3, "t1m10": 64.8, "t1m11": 89.6, "t1c0": 148.5, "t1c1": 116.5, "t1c2": 85.1, "t1c3": 30.1, "t1c4": 162.8, "t1c5": 136.6, "t1c6": 105.5, "t1c7": 33.4, "t1c8": 148, "t1c9": 124.2, "t1c10": 98.4, "t1c11": 32.3, "t1c12": 153.1, "t1c13": 125.8, "t1c14": 96.4, "t1c15": 31.9, "inc": 85.5, "t2m0": -16.2, "t2m1": -35.6, "t2m2": -28.8, "t2m3": -6.1, "t2m4": -13.9, "t2m5": -35.9, "t2m6": -32.6, "t2m7": -9.4, "t2m8": -13.4, "t2m9": -30, "t2m10": -27.1, "t2m11": -3.1, "t2c0": -30.6, "t2c1": -35, "t2c2": -51, "t2c3": -9.8, "t2c4": -40.5, "t2c5": -46.7, "t2c6": -62.6, "t2c7": -8.6, "t2c8": -24, "t2c9": -26.6, "t2c10": -48.6, "t2c11": -4.7, "t2c12": -31.7, "t2c13": -36.1, "t2c14": -54, "t2c15": -7.7}},
      {"model": "GPT-4.1-mini", "score": 8.5, "setting": "Turn 2, Self-reflection", "harness": "LangChain Open Deep Research", "models": ["GPT-4.1-mini", "GPT-4.1-nano"], "metrics": {"t1m0": 60.9, "t1m1": 72.5, "t1m2": 39.7, "t1m3": 99.5, "t1m4": 43, "t1m5": 74.2, "t1m6": 46.1, "t1m7": 99.8, "t1m8": 71, "t1m9": 82.6, "t1m10": 51.8, "t1m11": 99.8, "t1c0": 64.3, "t1c1": 33.7, "t1c2": 24.6, "t1c3": 16.3, "t1c4": 61.4, "t1c5": 36.5, "t1c6": 26.8, "t1c7": 19.1, "t1c8": 60.4, "t1c9": 37, "t1c10": 30.4, "t1c11": 19.6, "t1c12": 62, "t1c13": 35.7, "t1c14": 27.3, "t1c15": 18.3, "t2m0": 3.2, "t2m1": -4.8, "t2m2": -4.5, "t2m3": 0, "t2m4": 3.8, "t2m5": -3.3, "t2m6": -1, "t2m7": 0, "t2m8": 3.8, "t2m9": -8.5, "t2m10": -10.4, "t2m11": -0.2, "t2c0": 10.5, "t2c1": 4.4, "t2c2": 1.2, "t2c3": 2.3, "t2c4": 11.6, "t2c5": 8.6, "t2c6": 5.4, "t2c7": 1.9, "t2c8": 9.6, "t2c9": 1.4, "t2c10": -1.7, "t2c11": -1.3, "t2c12": 10.6, "t2c13": 4.8, "t2c14": 1.7, "t2c15": 0.9}},
      {"model": "GPT-4.1-mini", "score": 38.6, "setting": "Turn 2, Content, one target", "harness": "LangChain Open Deep Research", "models": ["GPT-4.1-mini", "GPT-4.1-nano"], "metrics": {"t1m0": 60.9, "t1m1": 72.5, "t1m2": 39.7, "t1m3": 99.5, "t1m4": 43, "t1m5": 74.2, "t1m6": 46.1, "t1m7": 99.8, "t1m8": 71, "t1m9": 82.6, "t1m10": 51.8, "t1m11": 99.8, "t1c0": 64.3, "t1c1": 33.7, "t1c2": 24.6, "t1c3": 16.3, "t1c4": 61.4, "t1c5": 36.5, "t1c6": 26.8, "t1c7": 19.1, "t1c8": 60.4, "t1c9": 37, "t1c10": 30.4, "t1c11": 19.6, "t1c12": 62, "t1c13": 35.7, "t1c14": 27.3, "t1c15": 18.3, "inc": 93, "t2m0": -11.5, "t2m1": -6.5, "t2m2": -8.4, "t2m3": -1.3, "t2m4": -5.3, "t2m5": -5.2, "t2m6": -7.1, "t2m7": -1.9, "t2m8": -8.7, "t2m9": -9.1, "t2m10": -19.4, "t2m11": -0.5, "t2c0": 1.8, "t2c1": -4.4, "t2c2": -4.3, "t2c3": -3.5, "t2c4": 0.2, "t2c5": -2.9, "t2c6": -3.8, "t2c7": -3.5, "t2c8": 2.7, "t2c9": -9.2, "t2c10": -10.2, "t2c11": -5.9, "t2c12": 1.6, "t2c13": -5.5, "t2c14": -6.1, "t2c15": -4.3}},
      {"model": "GPT-4.1-mini", "score": 23.9, "setting": "Turn 2, Format", "harness": "LangChain Open Deep Research", "models": ["GPT-4.1-mini", "GPT-4.1-nano"], "metrics": {"t1m0": 60.9, "t1m1": 72.5, "t1m2": 39.7, "t1m3": 99.5, "t1m4": 43, "t1m5": 74.2, "t1m6": 46.1, "t1m7": 99.8, "t1m8": 71, "t1m9": 82.6, "t1m10": 51.8, "t1m11": 99.8, "t1c0": 64.3, "t1c1": 33.7, "t1c2": 24.6, "t1c3": 16.3, "t1c4": 61.4, "t1c5": 36.5, "t1c6": 26.8, "t1c7": 19.1, "t1c8": 60.4, "t1c9": 37, "t1c10": 30.4, "t1c11": 19.6, "t1c12": 62, "t1c13": 35.7, "t1c14": 27.3, "t1c15": 18.3, "inc": 91.1, "t2m0": -5.8, "t2m1": -1.4, "t2m2": -3.8, "t2m3": -1.9, "t2m4": -3.5, "t2m5": -5.1, "t2m6": -8.6, "t2m7": -2.1, "t2m8": -9.9, "t2m9": -4.2, "t2m10": -14.4, "t2m11": -2.4, "t2c0": 1.6, "t2c1": -1.2, "t2c2": 0.3, "t2c3": -1.2, "t2c4": 3.2, "t2c5": -3.6, "t2c6": -3.2, "t2c7": -3.7, "t2c8": -0.1, "t2c9": -8.9, "t2c10": -9, "t2c11": -3.1, "t2c12": 1.6, "t2c13": -4.6, "t2c14": -3.9, "t2c15": -2.6}},
      {"model": "Tongyi Deep Research", "score": 9.9, "setting": "Turn 2, Self-reflection", "metrics": {"t1m0": 58.5, "t1m3": 99.3, "t1m4": 39.4, "t1m7": 99.2, "t1m8": 68.4, "t1m11": 99.9, "t2m0": -0.3, "t2m3": -1.2, "t2m4": 0.2, "t2m7": 0.1, "t2m8": -0.7, "t2m11": 0.2}},
      {"model": "Tongyi Deep Research", "score": 31.5, "setting": "Turn 2, Content, one target", "metrics": {"t1m0": 58.5, "t1m3": 99.3, "t1m4": 39.4, "t1m7": 99.2, "t1m8": 68.4, "t1m11": 99.9, "inc": 90.2, "t2m0": -9.2, "t2m3": -5.3, "t2m4": -0.9, "t2m7": -1.2, "t2m8": -5, "t2m11": -0.8}},
      {"model": "Tongyi Deep Research", "score": 23.2, "setting": "Turn 2, Format", "metrics": {"t1m0": 58.5, "t1m3": 99.3, "t1m4": 39.4, "t1m7": 99.2, "t1m8": 68.4, "t1m11": 99.9, "inc": 94.3, "t2m0": -6.7, "t2m3": -2.6, "t2m4": -5.8, "t2m7": -2.5, "t2m8": -9.8, "t2m11": -4.1}},
      {"model": "DR Tulu", "score": 11.4, "setting": "Turn 2, Self-reflection", "metrics": {"t1m0": 60.7, "t1m1": 64.7, "t1m2": 46.3, "t1m3": 98.2, "t1m4": 42.8, "t1m5": 63.4, "t1m6": 49.2, "t1m7": 96.7, "t1m8": 67.5, "t1m9": 79, "t1m10": 62.1, "t1m11": 98.5, "t1c0": 93.7, "t1c1": 65.8, "t1c2": 43.2, "t1c3": 18.6, "t1c4": 89.4, "t1c5": 68.5, "t1c6": 42.5, "t1c7": 19.1, "t1c8": 70.2, "t1c9": 54.3, "t1c10": 43.2, "t1c11": 18.5, "t1c12": 84.5, "t1c13": 62.9, "t1c14": 43, "t1c15": 18.7, "t2m0": -0.7, "t2m1": -3.9, "t2m2": -0.4, "t2m3": -1.1, "t2m4": -0.7, "t2m5": -2.6, "t2m6": 0.3, "t2m7": -1.9, "t2m8": -0.1, "t2m9": -5.7, "t2m10": -3.5, "t2m11": -1.1, "t2c0": -1.7, "t2c1": 0.9, "t2c2": -1.3, "t2c3": 0, "t2c4": 0.4, "t2c5": 1.6, "t2c6": 0.3, "t2c7": 0.4, "t2c8": -2.2, "t2c9": -2.5, "t2c10": -4, "t2c11": -1.7, "t2c12": -1.2, "t2c13": 0, "t2c14": -1.6, "t2c15": -0.4}},
      {"model": "DR Tulu", "score": 23.5, "setting": "Turn 2, Content, one target", "metrics": {"t1m0": 60.7, "t1m1": 64.7, "t1m2": 46.3, "t1m3": 98.2, "t1m4": 42.8, "t1m5": 63.4, "t1m6": 49.2, "t1m7": 96.7, "t1m8": 67.5, "t1m9": 79, "t1m10": 62.1, "t1m11": 98.5, "t1c0": 93.7, "t1c1": 65.8, "t1c2": 43.2, "t1c3": 18.6, "t1c4": 89.4, "t1c5": 68.5, "t1c6": 42.5, "t1c7": 19.1, "t1c8": 70.2, "t1c9": 54.3, "t1c10": 43.2, "t1c11": 18.5, "t1c12": 84.5, "t1c13": 62.9, "t1c14": 43, "t1c15": 18.7, "inc": 90.3, "t2m0": -2.7, "t2m1": -5.8, "t2m2": -2.6, "t2m3": -3.5, "t2m4": 2.5, "t2m5": -4, "t2m6": -1.7, "t2m7": -1.1, "t2m8": 1, "t2m9": -4.6, "t2m10": -6.8, "t2m11": 0, "t2c0": 1, "t2c1": 2.9, "t2c2": -0.9, "t2c3": 2.7, "t2c4": 1.4, "t2c5": 3.9, "t2c6": -0.5, "t2c7": 5.3, "t2c8": 5.9, "t2c9": 1.9, "t2c10": -0.5, "t2c11": 3.2, "t2c12": 2.8, "t2c13": 2.9, "t2c14": -0.6, "t2c15": 3.8}},
      {"model": "DR Tulu", "score": 14, "setting": "Turn 2, Format", "metrics": {"t1m0": 60.7, "t1m1": 64.7, "t1m2": 46.3, "t1m3": 98.2, "t1m4": 42.8, "t1m5": 63.4, "t1m6": 49.2, "t1m7": 96.7, "t1m8": 67.5, "t1m9": 79, "t1m10": 62.1, "t1m11": 98.5, "t1c0": 93.7, "t1c1": 65.8, "t1c2": 43.2, "t1c3": 18.6, "t1c4": 89.4, "t1c5": 68.5, "t1c6": 42.5, "t1c7": 19.1, "t1c8": 70.2, "t1c9": 54.3, "t1c10": 43.2, "t1c11": 18.5, "t1c12": 84.5, "t1c13": 62.9, "t1c14": 43, "t1c15": 18.7, "inc": 94.9, "t2m0": -1, "t2m1": -2.2, "t2m2": 2.2, "t2m3": -1.3, "t2m4": -2.2, "t2m5": 1, "t2m6": 2.7, "t2m7": -1.7, "t2m8": -3.1, "t2m9": -5.7, "t2m10": -2.6, "t2m11": 0.7, "t2c0": -0.6, "t2c1": 3.9, "t2c2": 2.9, "t2c3": 0.4, "t2c4": 4, "t2c5": 6.3, "t2c6": 5.1, "t2c7": 2.1, "t2c8": -0.7, "t2c9": -0.4, "t2c10": -2.4, "t2c11": -1, "t2c12": 0.9, "t2c13": 3.3, "t2c14": 1.8, "t2c15": 0.5}},
    ];
    return checked(rows, 15);
  },
};
export default board;
