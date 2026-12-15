import type { Leaderboard, LeaderboardRow } from './types.ts';
import { cleanCell, guardSnapshot, isRefRow, pdfText, sliceBetween } from '../lib/boards/np-acl5b-tables.ts';

const FEED = 'https://aclanthology.org/2026.findings-emnlp.148.pdf';

const board: Leaderboard = {
  benchmark: 'edudial',
  static: 'paper',
  url: 'https://aclanthology.org/2026.findings-emnlp.148/',
  feed: FEED,
  terms: 'Table 1 from the EduDial Findings of EMNLP 2026 paper (ACL Anthology, CC BY 4.0).',
  headline: 'Overall teaching quality average (1 to 5 scale) under automated machine evaluation across nine pedagogical dimensions.',
  stats: {
    humanAvg: { name: 'Human Overall Quality', unit: 'score', better: 'higher', note: 'Human expert average across nine pedagogical dimensions (1 to 5 scale).' },
    relevance: { name: 'Content Relevance (Machine)', unit: 'score', better: 'higher' },
    humanRelevance: { name: 'Content Relevance (Human)', unit: 'score', better: 'higher' },
    coverage: { name: 'Knowledge Coverage (Machine)', unit: '%', better: 'higher' },
    humanCoverage: { name: 'Knowledge Coverage (Human)', unit: '%', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(FEED);
    const sec = sliceBetween(text, /Closed Source Models/, /Table 1:\s*Comprehensive Machine/, 6000);

    const rows: LeaderboardRow[] = [];
    for (const line of sec.split(/\r?\n/)) {
      const m = line.match(/^\s*(.+?)\s+((?:\d+(?:\.\d+)?\s+){23}\d+(?:\.\d+)?)\s*$/);
      if (!m) continue;
      let rawModel = cleanCell(m[1]).replace(/\s*\([^)]*\)\s*$/, '').trim();
      if (!rawModel || isRefRow(rawModel)) continue;
      const nums = m[2].trim().split(/\s+/).map(Number);
      if (nums.length !== 24) continue;

      let setting: string | undefined;
      let model: string;
      if (/^Gemini-2\.5-Pro-Exp$/i.test(rawModel)) {
        model = 'Gemini 2.5 Pro (Mar 2025)';
      } else if (/^Gemini-2\.0-Flash-Exp$/i.test(rawModel)) {
        model = 'Gemini 2.0 Flash Experimental';
      } else if (/^Claude-3-7-Sonnet-Thinking$/i.test(rawModel)) {
        model = 'Claude 3.7 Sonnet';
        setting = 'Thinking';
      } else if (/^o3-mini-High$/i.test(rawModel)) {
        model = 'o3-mini';
        setting = 'high';
      } else if (/^GPT-3\.5$/i.test(rawModel)) {
        model = 'GPT-3.5-Turbo (snapshot unspecified)';
      } else {
        model = guardSnapshot(rawModel);
      }

      // Columns: 9 dimensions x (M, H) = indices 0..17; AVG M = 18, AVG H = 19; REL M = 20, REL H = 21; COV M = 22, COV H = 23
      rows.push({
        model,
        ...(setting ? { setting } : {}),
        score: nums[18],
        metrics: {
          humanAvg: nums[19],
          relevance: nums[20],
          humanRelevance: nums[21],
          coverage: nums[22],
          humanCoverage: nums[23],
        },
      });
    }
    return rows;
  },
};

export default board;
