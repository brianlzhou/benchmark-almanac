import type { Leaderboard, LeaderboardRow } from './types.ts';
import { guardSnapshot, pdfText, round, sliceBetween } from '../lib/boards/np-acl5c-tables.ts';

const FEED = 'https://aclanthology.org/2026.emnlp-main.1648.pdf';

// 12 judge columns of Table 4 (verified against rotated column headers and Section 5.2 / Table 6).
const JUDGES = [
  'Claude Sonnet 4.6',
  'Gemini 2.5 Pro',
  'Qwen3-32B',
  'Qwen3-Coder-Next',
  'Llama 4 Scout',
  'GPT-4o-mini',
  'DeepSeek-V3.1',
  'Gemini 2.5 Flash',
  'Phi-4',
  'Codestral 2508',
  'Mistral Small 3.2',
  'GPT-4.1-mini',
] as const;

const board: Leaderboard = {
  benchmark: 'cpjudgebench',
  static: 'paper',
  url: 'https://aclanthology.org/2026.emnlp-main.1648/',
  feed: FEED,
  terms: 'Table 4 from the CPJudgeBench EMNLP 2026 paper (2026.emnlp-main.1648, ACL Anthology, CC BY 4.0).',
  headline: 'Unweighted mean reference-free multi-class semantic-label accuracy (0 to 1) across CPMpy and MiniZinc from Table 4, with reference-based accuracies in stats.',
  parts: {
    cpmpy: { name: 'CPMpy (Reference-Free)', group: 'CP Language', unit: 'score' },
    minizinc: { name: 'MiniZinc (Reference-Free)', group: 'CP Language', unit: 'score' },
  },
  stats: {
    rbMean: { name: 'Reference-Based Mean Accuracy', unit: 'score', better: 'higher' },
    cpmpyRb: { name: 'CPMpy (Reference-Based)', unit: 'score', better: 'higher' },
    minizincRb: { name: 'MiniZinc (Reference-Based)', unit: 'score', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(FEED);
    const sec = sliceBetween(text, /Table 4:\s*Multi-class semantic-label accuracy/, /the generator[’']s self-assessment/, 8000);
    const overalls: number[][] = [];

    for (const line of sec.split(/\r?\n/)) {
      const m = line.match(/^\s*Overall\s+((?:\d\.\d{3}\s+){11}\d\.\d{3})\s*$/);
      if (!m) continue;
      overalls.push(m[1].trim().split(/\s+/).map(Number));
    }

    if (overalls.length !== 4) {
      throw new Error(`cpjudgebench: expected 4 Overall rows in Table 4, got ${overalls.length}`);
    }
    const [cpmpyRf, cpmpyRb, miniRf, miniRb] = overalls;

    const rows: LeaderboardRow[] = JUDGES.map((raw, i) => ({
      model: guardSnapshot(raw),
      score: round((cpmpyRf[i] + miniRf[i]) / 2, 4),
      metrics: {
        cpmpy: cpmpyRf[i],
        minizinc: miniRf[i],
        rbMean: round((cpmpyRb[i] + miniRb[i]) / 2, 4),
        cpmpyRb: cpmpyRb[i],
        minizincRb: miniRb[i],
      },
    }));

    return rows;
  },
};

export default board;
