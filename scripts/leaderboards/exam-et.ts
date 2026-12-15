// Exam-ET (Estonian National High School Exams): Table 1 (base) and Table 3 (instruct) of the TalTech thesis PDF.
// Scores are converted from 0-1 accuracy fractions to percentages (0-100), with all eight subject splits in metrics.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { pdfText } from '../lib/boards/pdf-text.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';

const FEED = 'https://digikogu.taltech.ee/et/Download/ca223650-1bd6-4f8f-a3db-1e24aae50c73';

const board: Leaderboard = {
  benchmark: 'exam-et',
  static: 'paper',
  url: 'https://digikogu.taltech.ee/et/item/10fe4d42-3876-40bf-8928-92576e7871ef',
  feed: FEED,
  terms: 'Open-access TalTech thesis PDF in TalTech Digital Collection (digikogu.taltech.ee).',
  aliases: {
    'Gemma 2 9B It': 'gemma-2-9b',
    'Gemma 2 27B It': 'gemma-2-27b',
    'Llama 3.1 8B Instruct': 'llama-3-1-8b',
    'Llama 3.1 70B Instruct': 'llama-3-1-70b',
    'Llama 3.1 405B Instruct': 'llama-3-1-405b',
    'Deepseek Chat V3': 'deepseek-v3',
    'Mistral Nemo Instruct': 'mistral-nemo',
    'Qwen2 72B Instruct': 'qwen2-72b',
    'Gemini 2.0 Flash 001': 'gemini-2-0-flash-feb-2025',
  },
  parts: {
    history: { name: 'History', group: 'Subject' },
    biology: { name: 'Biology', group: 'Subject' },
    estonianL2High: { name: 'Estonian L2 (High School)', group: 'Subject' },
    estonianL2Basic: { name: 'Estonian L2 (Basic School)', group: 'Subject' },
    physics: { name: 'Physics', group: 'Subject' },
    geography: { name: 'Geography', group: 'Subject' },
    chemistry: { name: 'Chemistry', group: 'Subject' },
    civics: { name: 'Civics', group: 'Subject' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(FEED);
    const rows: LeaderboardRow[] = [];
    const tableMarkers: [string, string][] = [
      ['Tabel 1. Erinevate baasmudelite', 'base'],
      ['Tabel 3. Erinevate juhendhäälestatud', 'instruct'],
    ];
    for (const [marker, kind] of tableMarkers) {
      let idx = text.indexOf(marker);
      const idx2 = text.indexOf(marker, idx + 20);
      if (idx2 > 0) idx = idx2;
      if (idx < 0) throw new Error(`Missing Exam-ET ${marker}`);
      const slice = text.slice(Math.max(0, idx - 2200), idx);
      for (const line of slice.split('\n')) {
        const m = line.trim().match(/^([A-Za-z][A-Za-z0-9 .-]+?)\s+(0\.\d+)\s+(0\.\d+)\s+(0\.\d+)\s+(0\.\d+)\s+(0\.\d+)\s+(0\.\d+)\s+(0\.\d+)\s+(0\.\d+)\s+(0\.\d+)$/);
        if (!m) continue;
        const model = m[1].trim();
        if (/^(Juhuslik|Mudelite keskmine)$/i.test(model)) continue;
        rows.push({
          model,
          setting: kind === 'base' ? 'base' : undefined,
          score: Number(m[2]) * 100,
          metrics: {
            history: Number(m[3]) * 100,
            biology: Number(m[4]) * 100,
            estonianL2High: Number(m[5]) * 100,
            estonianL2Basic: Number(m[6]) * 100,
            physics: Number(m[7]) * 100,
            geography: Number(m[8]) * 100,
            chemistry: Number(m[9]) * 100,
            civics: Number(m[10]) * 100,
          },
        });
      }
    }
    return checked(rows, 15);
  },
};

export default board;
