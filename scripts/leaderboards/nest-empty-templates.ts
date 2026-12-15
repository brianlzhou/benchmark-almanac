import type { Leaderboard, LeaderboardRow } from './types.ts';
import { cleanCell, guardSnapshot, isRefRow, pdfText, round, sliceBetween } from '../lib/boards/np-acl5b-tables.ts';

const FEED = 'https://aclanthology.org/2026.emnlp-main.1010.pdf';

const MODEL_MAP: Record<string, string> = {
  'GPT-4o': 'GPT-4o (Nov 2024)',
  'GPT-3.5-turbo': 'GPT-3.5 Turbo (Jan 2024)',
};

const board: Leaderboard = {
  benchmark: 'nest-empty-templates',
  static: 'paper',
  url: 'https://aclanthology.org/2026.emnlp-main.1010/',
  feed: FEED,
  terms: 'Table 3 from the NEST EMNLP 2026 paper (ACL Anthology, CC BY 4.0).',
  headline: 'Plain mean of Empty Template accuracy across Structural Schema Parsing (Task 1), Cell-Header Alignment (Task 2), and Generative Infilling (Task 3) for HTML-input models.',
  parts: {
    ssp: 'Schema Parsing (Empty Template)',
    cha: 'Cell-Header Alignment (Empty Template)',
    infilling: 'Generative Infilling (Empty Template)',
  },
  stats: {
    filledSsp: { name: 'Schema Parsing (Filled Control)', unit: '%', better: 'higher' },
    filledCha: { name: 'Cell-Header Alignment (Filled Control)', unit: '%', better: 'higher' },
    filledInfilling: { name: 'Generative Infilling (Filled Control)', unit: '%', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(FEED);
    const sec = sliceBetween(
      text,
      /Task 1:\s*Schema Parsing\s+Task 2:\s*CHA\s+Task 3:\s*Infilling/,
      /Task Average/,
      4000,
    );

    const rows: LeaderboardRow[] = [];
    for (const line of sec.split(/\r?\n/)) {
      const m = line.match(
        /^\s*(.+?)\s{2,}(\d+(?:\.\d+)?)%\s+(\d+(?:\.\d+)?)%\s+[+-]\d+(?:\.\d+)?%\s+(\d+(?:\.\d+)?)%\s+(\d+(?:\.\d+)?)%\s+[+-]\d+(?:\.\d+)?%\s+(\d+(?:\.\d+)?)%\s+(\d+(?:\.\d+)?)%\s+[+-]\d+(?:\.\d+)?%\s*$/,
      );
      if (!m) continue;
      const rawModel = cleanCell(m[1]);
      if (!rawModel || isRefRow(rawModel)) continue;
      const filledSsp = Number(m[2]);
      const ssp = Number(m[3]);
      const filledCha = Number(m[4]);
      const cha = Number(m[5]);
      const filledInfilling = Number(m[6]);
      const infilling = Number(m[7]);
      const model = MODEL_MAP[rawModel] ?? guardSnapshot(rawModel);
      rows.push({
        model,
        score: round((ssp + cha + infilling) / 3, 2),
        metrics: {
          ssp,
          cha,
          infilling,
          filledSsp,
          filledCha,
          filledInfilling,
        },
      });
    }
    return rows;
  },
};

export default board;
