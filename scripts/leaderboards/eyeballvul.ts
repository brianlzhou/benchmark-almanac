// eyeballvul tests whether long-context LLMs detect real vulnerabilities in code repository revisions.
// Figure 3 on page 5 reports Precision, Recall and F1 score (%) for seven frontier models, parsed directly from the PDF text layer.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { pdfText } from '../lib/boards/pdf-text.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';

const FEED = 'https://arxiv.org/pdf/2407.08708';

const MODELS = [
  'Claude 3 Haiku',
  'Claude 3 Sonnet',
  'Claude 3 Opus',
  'Claude 3.5 Sonnet',
  'GPT-4o',
  'GPT-4 Turbo',
  'Gemini 1.5 Pro',
] as const;

const board: Leaderboard = {
  benchmark: 'eyeballvul',
  static: 'paper',
  url: 'https://arxiv.org/abs/2407.08708',
  feed: FEED,
  terms: 'Published by the authors on arXiv at https://arxiv.org/abs/2407.08708 with robots.txt allowing PDF access.',
  stats: {
    precision: { name: 'Precision', unit: '%', better: 'higher' },
    recall: { name: 'Recall', unit: '%', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const pages = (await pdfText(FEED)).split('\f');
    const page = pages.find((p) => p.includes('Figure 3: Precision, recall, and F1 score'));
    if (!page) throw new Error('eyeballvul Figure 3 page not found');

    const lines = page.split(/\r?\n/);
    const idxTop = lines.findIndex((l) => /10\.1%\s+14\.1%\s+13\.1%/.test(l));
    if (idxTop < 0) throw new Error('eyeballvul Figure 3 F1 line not found');

    const pcts = (s: string) => [...s.matchAll(/(\d+\.\d+)%/g)].map((m) => Number(m[1]));
    const f1Top = pcts(lines[idxTop]);
    const f1Haiku = pcts(lines[idxTop + 1]);
    const recallLine = pcts(lines[idxTop + 2]);
    const precLine = pcts(lines[idxTop + 3]);

    const f1s = [f1Haiku[0], ...f1Top];
    if (f1s.length !== 7 || recallLine.length !== 7 || precLine.length !== 7) {
      throw new Error(`Unexpected Figure 3 series lengths: ${f1s.length}/${recallLine.length}/${precLine.length}`);
    }

    const rows: LeaderboardRow[] = MODELS.map((model, i) => ({
      model,
      score: f1s[i],
      metrics: {
        precision: precLine[i],
        recall: recallLine[i],
      },
    }));
    return checked(rows, 7);
  },
};

export default board;
