// BioML-bench: biomedical machine-learning agent benchmark (Table 2 of the bioRxiv v2 preprint).
// Headline score is penalized Leaderboard Percentile (failed runs scored as zero), with non-penalized and medal stats.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { pdfText } from '../lib/boards/pdf-text.ts';

const FEED = 'https://www.biorxiv.org/content/10.1101/2025.09.01.673319v2.full.pdf';

const board: Leaderboard = {
  benchmark: 'bioml-bench',
  static: 'paper',
  harnesses: 'system',
  url: 'https://doi.org/10.1101/2025.09.01.673319',
  feed: FEED,
  terms: 'Public bioRxiv preprint (doi:10.1101/2025.09.01.673319v2); scores are credited to the authors.',
  stats: {
    meanRank: { name: 'Mean rank', unit: 'score', better: 'lower' },
    aboveMedian: { name: 'Tasks above median', unit: '%', better: 'higher' },
    anyMedal: { name: 'Any medal rate', unit: '%', better: 'higher' },
    completionRate: { name: 'Completion rate', unit: '%', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(FEED);
    const start = text.indexOf('Table 2: Overall BioML-bench performance.');
    if (start < 0) throw new Error('Missing BioML-bench Table 2');
    const chunk = text.slice(start, start + 1800);
    const rows: LeaderboardRow[] = [];
    let inNonPenalized = false;
    for (const line of chunk.split('\n')) {
      if (/Non-penalized/.test(line)) inNonPenalized = true;
      if (inNonPenalized) break;
      const m = line.match(/(?:Penalized\s+)?([A-Za-z][A-Za-z0-9_-]+)\s+(\d+\.\d+)\s*±\s*(\d+\.\d+)\s+(\d+\.\d+)\s*±\s*\d+\.\d+\s+(\d+\.\d+)\s*±\s*\d+\.\d+\s+(\d+\.\d+)\s*±\s*\d+\.\d+\s+(\d+\.\d+)/);
      if (!m) continue;
      const agent = m[1].trim();
      if (/^Dummy$/i.test(agent)) continue;
      const score = Number(m[2]);
      const sem = Number(m[3]);
      rows.push({
        model: agent,
        harness: agent,
        score,
        low: score - sem,
        high: score + sem,
        date: '2025-09-01',
        metrics: {
          meanRank: Number(m[4]),
          aboveMedian: Number(m[5]),
          anyMedal: Number(m[6]),
          completionRate: Number(m[7]),
        },
      });
    }
    if (rows.length < 4) throw new Error(`Expected 4 BioML-bench agent rows, got ${rows.length}`);
    return rows;
  },
};

export default board;
