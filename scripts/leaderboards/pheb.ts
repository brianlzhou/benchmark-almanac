// PHEB (Portuguese National High School Exams Benchmark, pt_exams): Table 3 (PT-E CoT column) of the AMALIA PROPOR 2026 paper.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { pdfText } from '../lib/boards/pdf-text.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';

const FEED = 'https://aclanthology.org/2026.propor-1.38.pdf';

const board: Leaderboard = {
  benchmark: 'pheb',
  static: 'paper',
  url: 'https://aclanthology.org/2026.propor-1.38/',
  feed: FEED,
  terms: 'The ACL Anthology publishes the paper under CC BY 4.0 at https://aclanthology.org/2026.propor-1.38/.',
  aliases: {
    'Llama 3.1-8B': 'llama-3-1-8b',
    'Gemma 2-9B': 'gemma-2-9b',
    'Gemma 3-12B': 'gemma-3-12b',
    'Qwen 2.5-7B': 'qwen2-5-7b',
    'Qwen 3-8B': 'qwen3-8b',
    'Ministral-8B': 'ministral-8b',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(FEED);
    const caption = text.indexOf('Table 3: Results of instruction-tuned variants.');
    if (caption < 0) throw new Error('Missing AMALIA Table 3');
    const start = text.lastIndexOf('ARC-C', caption);
    if (start < 0) throw new Error('Missing AMALIA Table 3 header');
    const rows: LeaderboardRow[] = [];
    for (const line of text.slice(start, caption).split('\n')) {
      const m = line.trim().match(/^([A-Za-z][A-Za-z0-9 .-]+?)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)\s+(\d+\.\d+)$/);
      if (!m) continue;
      const name = m[1].trim();
      // Table 3 says instruction-tuned but gives no Mistral version.
      rows.push({ model: name === 'Mistral-7B' ? name + ' (version unspecified)' : name, setting: 'CoT', score: Number(m[7]) });
    }
    return checked(rows, 10);
  },
};

export default board;
