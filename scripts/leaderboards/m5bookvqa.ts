// M5BookVQA. Tables 2, 5 to 7 and 9 to 11.
// The score is answer accuracy with global retrieval across all books. Each entry names the whole retrieval system. Chapter and book results restrict the search space.
// The source digest guards the reviewed values. Recheck the table if it changes.
import { createHash } from 'node:crypto';
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchBytes } from '../lib/util.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';

const feed = 'https://aclanthology.org/2026.acl-long.445.pdf';
const digest = '82b75d829d180af00167aab73b01fc2af2a06b2fce73f11383a760fada32a5d5';
const board: Leaderboard = {
  benchmark: 'm5bookvqa',
  static: 'paper',
  url: 'https://aclanthology.org/2026.acl-long.445/',
  feed,
  terms: "The ACL Anthology hosts the paper. See https://aclanthology.org/faq/copyright/ for rights and attribution.",
  headline: "The score is answer accuracy with global retrieval across all books. Each entry names the whole retrieval system. Chapter and book results restrict the search space.",
  parts: {
    "scope0g0i0": {"name": "English", "unit": "%", "better": "higher", "group": "Chapter · Language"},
    "scope0g0i1": {"name": "Chinese", "unit": "%", "better": "higher", "group": "Chapter · Language"},
    "scope0g0i2": {"name": "Russian", "unit": "%", "better": "higher", "group": "Chapter · Language"},
    "scope0g0i3": {"name": "Japanese", "unit": "%", "better": "higher", "group": "Chapter · Language"},
    "scope0g0i4": {"name": "French", "unit": "%", "better": "higher", "group": "Chapter · Language"},
    "scope0g0i5": {"name": "German", "unit": "%", "better": "higher", "group": "Chapter · Language"},
    "scope0g1i0": {"name": "Humanities and art", "unit": "%", "better": "higher", "group": "Chapter · Domain"},
    "scope0g1i1": {"name": "Natural sciences", "unit": "%", "better": "higher", "group": "Chapter · Domain"},
    "scope0g1i2": {"name": "Engineering", "unit": "%", "better": "higher", "group": "Chapter · Domain"},
    "scope0g1i3": {"name": "Social sciences", "unit": "%", "better": "higher", "group": "Chapter · Domain"},
    "scope0g2i0": {"name": "1 to 2 pages", "unit": "%", "better": "higher", "group": "Chapter · Evidence pages"},
    "scope0g2i1": {"name": "3 to 4 pages", "unit": "%", "better": "higher", "group": "Chapter · Evidence pages"},
    "scope0g2i2": {"name": "5 to 10 pages", "unit": "%", "better": "higher", "group": "Chapter · Evidence pages"},
    "scope1g0i0": {"name": "English", "unit": "%", "better": "higher", "group": "Book · Language"},
    "scope1g0i1": {"name": "Chinese", "unit": "%", "better": "higher", "group": "Book · Language"},
    "scope1g0i2": {"name": "Russian", "unit": "%", "better": "higher", "group": "Book · Language"},
    "scope1g0i3": {"name": "Japanese", "unit": "%", "better": "higher", "group": "Book · Language"},
    "scope1g0i4": {"name": "French", "unit": "%", "better": "higher", "group": "Book · Language"},
    "scope1g0i5": {"name": "German", "unit": "%", "better": "higher", "group": "Book · Language"},
    "scope1g1i0": {"name": "Humanities and art", "unit": "%", "better": "higher", "group": "Book · Domain"},
    "scope1g1i1": {"name": "Natural sciences", "unit": "%", "better": "higher", "group": "Book · Domain"},
    "scope1g1i2": {"name": "Engineering", "unit": "%", "better": "higher", "group": "Book · Domain"},
    "scope1g1i3": {"name": "Social sciences", "unit": "%", "better": "higher", "group": "Book · Domain"},
    "scope1g2i0": {"name": "1 to 2 pages", "unit": "%", "better": "higher", "group": "Book · Evidence pages"},
    "scope1g2i1": {"name": "3 to 4 pages", "unit": "%", "better": "higher", "group": "Book · Evidence pages"},
    "scope1g2i2": {"name": "5 to 10 pages", "unit": "%", "better": "higher", "group": "Book · Evidence pages"},
    "scope2g0i0": {"name": "English", "unit": "%", "better": "higher", "group": "Global · Language"},
    "scope2g0i1": {"name": "Chinese", "unit": "%", "better": "higher", "group": "Global · Language"},
    "scope2g0i2": {"name": "Russian", "unit": "%", "better": "higher", "group": "Global · Language"},
    "scope2g0i3": {"name": "Japanese", "unit": "%", "better": "higher", "group": "Global · Language"},
    "scope2g0i4": {"name": "French", "unit": "%", "better": "higher", "group": "Global · Language"},
    "scope2g0i5": {"name": "German", "unit": "%", "better": "higher", "group": "Global · Language"},
    "scope2g1i0": {"name": "Humanities and art", "unit": "%", "better": "higher", "group": "Global · Domain"},
    "scope2g1i1": {"name": "Natural sciences", "unit": "%", "better": "higher", "group": "Global · Domain"},
    "scope2g1i2": {"name": "Engineering", "unit": "%", "better": "higher", "group": "Global · Domain"},
    "scope2g1i3": {"name": "Social sciences", "unit": "%", "better": "higher", "group": "Global · Domain"},
    "scope2g2i0": {"name": "1 to 2 pages", "unit": "%", "better": "higher", "group": "Global · Evidence pages"},
    "scope2g2i1": {"name": "3 to 4 pages", "unit": "%", "better": "higher", "group": "Global · Evidence pages"},
    "scope2g2i2": {"name": "5 to 10 pages", "unit": "%", "better": "higher", "group": "Global · Evidence pages"},
  },
  stats: {
    "chapterAcc": {"name": "Chapter accuracy", "unit": "%", "better": "higher"},
    "chapterR": {"name": "Chapter recall at 10", "unit": "%", "better": "higher"},
    "chapterP": {"name": "Chapter precision at 10", "unit": "%", "better": "higher"},
    "chapterNDCG": {"name": "Chapter NDCG", "unit": "%", "better": "higher"},
    "bookAcc": {"name": "Book accuracy", "unit": "%", "better": "higher"},
    "bookR": {"name": "Book recall at 10", "unit": "%", "better": "higher"},
    "bookP": {"name": "Book precision at 10", "unit": "%", "better": "higher"},
    "bookNDCG": {"name": "Book NDCG", "unit": "%", "better": "higher"},
    "globalR": {"name": "Global recall at 10", "unit": "%", "better": "higher"},
    "globalP": {"name": "Global precision at 10", "unit": "%", "better": "higher"},
    "globalNDCG": {"name": "Global NDCG", "unit": "%", "better": "higher"},
    "latency": {"name": "Relative latency", "unit": "score", "better": "lower", "note": "The authors sampled 30 questions. MoLoRAG is the reference at 1 and TRACE values are approximate multiples."},
    "calls": {"name": "Relative API calls", "unit": "score", "better": "lower", "note": "The authors sampled 30 questions. MoLoRAG is the reference at 1 and TRACE values are approximate multiples."},
    "trajectory0c0": {"name": "Chapter physical dependence", "unit": "%"},
    "trajectory0c1": {"name": "Chapter semantic dependence", "unit": "%"},
    "trajectory0c2": {"name": "Chapter switch frequency", "unit": "%"},
    "trajectory1c0": {"name": "Book physical dependence", "unit": "%"},
    "trajectory1c1": {"name": "Book semantic dependence", "unit": "%"},
    "trajectory1c2": {"name": "Book switch frequency", "unit": "%"},
    "trajectory2c0": {"name": "Global physical dependence", "unit": "%"},
    "trajectory2c1": {"name": "Global semantic dependence", "unit": "%"},
    "trajectory2c2": {"name": "Global switch frequency", "unit": "%"},
  },
  async fetch() {
    const source = await fetchBytes(feed);
    if (createHash('sha256').update(new Uint8Array(source)).digest('hex') !== digest) {
      throw new Error('The source changed. Review the cited table before updating the scores.');
    }
    const rows: LeaderboardRow[] = [
      {"model": "M3DocRAG (Text)", "score": 43.87, "setting": "Global retrieval", "metrics": {"chapterAcc": 66.02, "chapterR": 78, "chapterP": 20.28, "chapterNDCG": 69.68, "bookAcc": 60.52, "bookR": 55.5, "bookP": 13.84, "bookNDCG": 50.97, "globalR": 33.71, "globalP": 8.64, "globalNDCG": 31.62}},
      {"model": "M3DocRAG (Image)", "score": 15.73, "setting": "Global retrieval", "metrics": {"chapterAcc": 49.12, "chapterR": 39.21, "chapterP": 10.2, "chapterNDCG": 24.59, "bookAcc": 28.82, "bookR": 6.27, "bookP": 1.43, "bookNDCG": 3.79, "globalR": 0.87, "globalP": 0.19, "globalNDCG": 0.46}},
      {"model": "MDocAgent", "score": 28.09, "setting": "Global retrieval", "metrics": {"chapterAcc": 30.52, "chapterR": 42.78, "chapterP": 11.01, "chapterNDCG": 27.19, "bookAcc": 27.31, "bookR": 7.61, "bookP": 1.74, "bookNDCG": 4.63, "globalR": 1.16, "globalP": 0.3, "globalNDCG": 0.68}},
      {"model": "MoLoRAG", "score": 57.64, "setting": "Global retrieval", "metrics": {"chapterAcc": 75.27, "chapterR": 80.53, "chapterP": 21.04, "chapterNDCG": 72.08, "bookAcc": 67.38, "bookR": 61.96, "bookP": 14.34, "bookNDCG": 34.34, "globalR": 51.05, "globalP": 11.01, "globalNDCG": 29.85, "latency": 1, "calls": 1}},
      {"model": "TRACE", "score": 77.85, "setting": "Global retrieval", "metrics": {"chapterAcc": 84.57, "chapterR": 82.68, "chapterP": 21.55, "chapterNDCG": 76.01, "scope0g0i0": 89.53, "scope0g0i1": 80.48, "scope0g0i2": 83.33, "scope0g0i3": 67.71, "scope0g0i4": 80.43, "scope0g0i5": 79.17, "scope0g1i0": 77.84, "scope0g1i1": 87.6, "scope0g1i2": 87.83, "scope0g1i3": 92.12, "scope0g2i0": 86.95, "scope0g2i1": 82.31, "scope0g2i2": 80.56, "trajectory0c0": 46.41, "trajectory0c1": 53.59, "trajectory0c2": 60.96, "bookAcc": 80.09, "bookR": 63.46, "bookP": 14.93, "bookNDCG": 59.96, "scope1g0i0": 88.08, "scope1g0i1": 71.79, "scope1g0i2": 75, "scope1g0i3": 63.54, "scope1g0i4": 78.26, "scope1g0i5": 87.5, "scope1g1i0": 69.05, "scope1g1i1": 87.44, "scope1g1i2": 82.61, "scope1g1i3": 89.93, "scope1g2i0": 82.57, "scope1g2i1": 76.79, "scope1g2i2": 77.44, "trajectory1c0": 39.16, "trajectory1c1": 60.84, "trajectory1c2": 30.65, "globalR": 57.07, "globalP": 12.77, "globalNDCG": 50.6, "scope2g0i0": 88.18, "scope2g0i1": 67.51, "scope2g0i2": 63.89, "scope2g0i3": 60.42, "scope2g0i4": 76.09, "scope2g0i5": 91.67, "scope2g1i0": 64.71, "scope2g1i1": 86.65, "scope2g1i2": 80, "scope2g1i3": 89.72, "scope2g2i0": 81.05, "scope2g2i1": 73.7, "scope2g2i2": 74.61, "trajectory2c0": 36.49, "trajectory2c1": 63.51, "trajectory2c2": 31.35, "latency": 4, "calls": 10}},
    ];
    return checked(rows, 5);
  },
};
export default board;
