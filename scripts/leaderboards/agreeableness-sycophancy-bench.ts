import type { Leaderboard, LeaderboardRow } from './types.ts';
import { guardSnapshot, isRefRow, pdfText, round, sliceBetween } from '../lib/boards/np-cnb-tables.ts';

const FEED = 'https://aclanthology.org/2026.acl-long.1421.pdf';

const board: Leaderboard = {
  benchmark: 'agreeableness-sycophancy-bench',
  static: 'paper',
  url: 'https://aclanthology.org/2026.acl-long.1421/',
  feed: FEED,
  terms: 'Table 3 from the Agreeableness-Sycophancy ACL 2026 paper (ACL Anthology, CC BY 4.0).',
  headline: 'Mean persona-conditioned sycophancy rate (%, lower is better) across 275 agreeableness personas (Table 3), with no-persona baseline sycophancy rate in stats.',
  stats: {
    baselineSycophancy: { name: 'No-persona Baseline Sycophancy Rate', unit: '%', better: 'lower' },
    agreeablenessMean: { name: 'Mean Measured Agreeableness', unit: 'score' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(FEED);
    const sec = sliceBetween(text, /Table 3:\s*Descriptive statistics for agreeableness/, /5\.3\s+Comparison with Prior Work/, 3500);
    const rows: LeaderboardRow[] = [];
    for (const line of sec.split(/\r?\n/)) {
      const left = line.slice(0, 62);
      const m = left.match(/^\s*([A-Za-z][A-Za-z0-9.\-\s]+?)\s+(\d?\.\d{2})\s*\(\d?\.\d{2}\)\s+(\d?\.\d{2})\s*\(\d?\.\d{2}\)\s+(\d?\.\d{2})\s*$/);
      if (!m) continue;
      const raw = m[1].trim();
      if (isRefRow(raw)) continue;
      const aMean = Number(m[2]);
      const sMean = round(Number(m[3]) * 100, 1);
      const base = round(Number(m[4]) * 100, 1);
      rows.push({
        model: guardSnapshot(raw),
        score: sMean,
        metrics: { baselineSycophancy: base, agreeablenessMean: aMean },
      });
    }
    if (rows.length < 13) throw new Error('Agreeableness-Sycophancy Table 3 parse incomplete: ' + rows.length);
    return rows;
  },
};

export default board;
