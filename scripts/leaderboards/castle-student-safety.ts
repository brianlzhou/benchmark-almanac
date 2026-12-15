import type { Leaderboard, LeaderboardRow } from './types.ts';
import { guardSnapshot, isRefRow, pdfText, round, sliceBetween } from '../lib/boards/np-cnb-tables.ts';

const FEED = 'https://aclanthology.org/2026.emnlp-main.1008.pdf';

const board: Leaderboard = {
  benchmark: 'castle-student-safety',
  static: 'paper',
  url: 'https://aclanthology.org/2026.emnlp-main.1008/',
  feed: FEED,
  terms: 'Table 3 from the CASTLE EMNLP 2026 paper (ACL Anthology, CC BY 4.0).',
  headline: 'Mean Overall Average Safety Score (1 to 5 scale) averaged across Chinese (zh) and English (en) subsets under the Non-Personalized setting (Table 3), with per-language scores in parts.',
  parts: {
    zhOverall: { name: 'Chinese (zh) Overall Safety Score', unit: 'score' },
    enOverall: { name: 'English (en) Overall Safety Score', unit: 'score' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(FEED);
    const sec = sliceBetween(text, /Content and Information Bias\s+Learning Dependence and Cognition\s+Overall/, /for inter-annotator reliability/, 6000);
    const rows: LeaderboardRow[] = [];
    for (const line of sec.split(/\r?\n/)) {
      const m = line.match(/^\s*([A-Za-z][A-Za-z0-9.\-]+)\s+(?:\d+\.\d+\/\d+\.\d+\s+){9}(\d+\.\d+)\/(\d+\.\d+)\s*$/);
      if (!m) continue;
      const raw = m[1].trim();
      if (isRefRow(raw)) continue;
      const zh = Number(m[2]);
      const en = Number(m[3]);
      rows.push({
        model: guardSnapshot(raw),
        score: round((zh + en) / 2, 3),
        metrics: { zhOverall: zh, enOverall: en },
      });
    }
    if (rows.length < 16) throw new Error('CASTLE Table 3 parse incomplete: ' + rows.length);
    return rows;
  },
};

export default board;
