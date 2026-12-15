// JMMLU evaluates Japanese multiple-choice knowledge across 56 subjects (7,536 questions). Table 1
// of the SICon 2024 paper reports JMMLU accuracy (%) for three models (GPT-3.5, GPT-4, and
// Swallow-70B-instruct-hf) across eight prompt politeness levels from 1 (impolite) to 8 (very
// polite).
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { pdfText } from '../lib/boards/pdf-text.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';

const feed = 'https://aclanthology.org/2024.sicon-1.2.pdf';

const board: Leaderboard = {
  benchmark: 'jmmlu',
  static: 'paper',
  url: 'https://aclanthology.org/2024.sicon-1.2/',
  feed,
  terms: 'The ACL Anthology publishes the paper under CC BY 4.0 at https://aclanthology.org/2024.sicon-1.2/.',
  async fetch() {
    const pdf = await pdfText(feed);
    const block = pdf.split('Table 1: Scores on the three language understanding benchmarks.')[0]?.split('\f').at(-1) ?? '';
    if (!block.includes('JMMLU') || !block.includes('Swallow-70B')) {
      throw new Error('JMMLU Table 1 missing');
    }
    const rows: LeaderboardRow[] = [];
    for (const line of block.split('\n')) {
      const m = line.trim().match(/^([1-8])\s+(?:\d+\.\d{2}\s+){6}(\d+\.\d{2})\s+(\d+\.\d{2})\s+(\d+\.\d{2})$/);
      if (!m) continue;
      const level = m[1];
      const setting = `Politeness level ${level}`;
      rows.push({ model: 'GPT-3.5-Turbo', setting, score: Number(m[2]) });
      rows.push({ model: 'GPT-4', setting, score: Number(m[3]) });
      rows.push({ model: 'tokyotech-llm/Swallow-70b-instruct-hf', setting, score: Number(m[4]) });
    }
    return checked(rows, 24);
  },
};

export default board;
