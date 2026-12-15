// DeepFund tests LLM multi-agent portfolio management in live markets. Table 3 reports overall trading
// performance for nine LLMs sorted by cumulative return CR (%), alongside buy-and-hold relative return,
// Sharpe ratio, maximum drawdown, win rate, beta, and alpha. The S&P 500 market benchmark row is skipped.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { pdfText } from '../lib/boards/pdf-text.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';

const feed = 'https://proceedings.neurips.cc/paper_files/paper/2025/file/f37b0e09b90e9a6833aacf5768362b54-Paper-Datasets_and_Benchmarks_Track.pdf';

const board: Leaderboard = {
  benchmark: 'deepfund',
  static: 'paper',
  url: 'https://github.com/HKUSTDial/DeepFund',
  feed,
  terms: 'NeurIPS publishes the paper at https://proceedings.neurips.cc/ and the authors publish code at https://github.com/HKUSTDial/DeepFund.',
  aliases: {
    'DeepSeek-V3-0324': 'deepseek-v3-mar-2025',
    'Gemini 2.5 Flash (Apr 2025)': 'gemini-2-5-flash-apr-2025',
  },
  stats: {
    crBnh: { name: 'Buy-and-hold relative return', unit: '%', better: 'higher' },
    sr: { name: 'Sharpe ratio', unit: 'score', better: 'higher' },
    mdd: { name: 'Max drawdown', unit: '%', better: 'lower' },
    wr: { name: 'Win rate', unit: '%', better: 'higher' },
    beta: { name: 'Beta', unit: 'score' },
    alpha: { name: 'Alpha', unit: 'score', better: 'higher' },
  },
  async fetch() {
    const pdf = await pdfText(feed);
    const section = pdf.split('Table 3: Overall trading performance of LLMs in DeepFund')[1]?.split('The Live Market Gauntlet')[0];
    if (!section?.includes('CR(%)') || !section.includes('MDD (%)')) {
      throw new Error('Missing DeepFund Table 3');
    }
    const exactNames: Record<string, string> = {
      'DeepSeek-V3': 'DeepSeek-V3-0324',
      'Gemini 2.5 Flash': 'Gemini 2.5 Flash (Apr 2025)',
    };
    const rows: LeaderboardRow[] = [];
    const rowRe = /^\s*([A-Za-z][^\n]*?)\s+([+-]?\d+(?:\.\d+)?)\s+([+-]?\d+(?:\.\d+)?)\s+([+-]?\d+(?:\.\d+)?)\s+(\d+(?:\.\d+)?)\s+(\d+(?:\.\d+)?)\s+([+-]?\d+(?:\.\d+)?)\s+([+-]?\d+(?:\.\d+)?)\s*$/gm;
    for (const m of section.matchAll(rowRe)) {
      const rawModel = m[1].trim();
      if (/^S&P/i.test(rawModel)) continue;
      const model = exactNames[rawModel] ?? rawModel;
      const [score, crBnh, sr, mdd, wr, beta, alpha] = [m[2], m[3], m[4], m[5], m[6], m[7], m[8]].map(Number);
      rows.push({ model, score, metrics: { crBnh, sr, mdd, wr, beta, alpha } });
    }
    return checked(rows, 9);
  },
};

export default board;
