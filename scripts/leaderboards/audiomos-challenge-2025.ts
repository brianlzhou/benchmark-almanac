import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';

const FEED = 'https://docs.google.com/spreadsheets/d/17s9hKRwbvDlcGDgJUm5tN6UHX7rqBk2lyv8xFwUsUPg/export?format=csv&gid=0';

const num = (s: string | undefined): number | undefined => {
  if (!s) return undefined;
  const v = Number(s.trim());
  return Number.isFinite(v) ? v : undefined;
};

const board: Leaderboard = {
  benchmark: 'audiomos-challenge-2025',
  url: 'https://docs.google.com/spreadsheets/d/17s9hKRwbvDlcGDgJUm5tN6UHX7rqBk2lyv8xFwUsUPg/edit?gid=0',
  feed: FEED,
  terms: 'Public Track 1 results spreadsheet published by the AudioMOS Challenge 2025 organizers.',
  headline: 'Track 1 system-level overall musical quality Spearman rank correlation (SRCC).',
  parts: {
    sysTextAlignmentSrcc: { name: 'System-level textual alignment SRCC', group: 'Track 1 SRCC' },
    uttMusicalQualitySrcc: { name: 'Utterance-level musical quality SRCC', group: 'Track 1 SRCC' },
    uttTextAlignmentSrcc: { name: 'Utterance-level textual alignment SRCC', group: 'Track 1 SRCC' },
  },
  stats: {
    uttMqMse: { name: 'Utterance musical quality MSE', unit: 'score', better: 'lower' },
    uttMqLcc: { name: 'Utterance musical quality LCC', unit: 'score', better: 'higher' },
    uttMqKtau: { name: 'Utterance musical quality Kendall tau', unit: 'score', better: 'higher' },
    sysMqMse: { name: 'System musical quality MSE', unit: 'score', better: 'lower' },
    sysMqLcc: { name: 'System musical quality LCC', unit: 'score', better: 'higher' },
    sysMqKtau: { name: 'System musical quality Kendall tau', unit: 'score', better: 'higher' },
    uttTaMse: { name: 'Utterance textual alignment MSE', unit: 'score', better: 'lower' },
    uttTaLcc: { name: 'Utterance textual alignment LCC', unit: 'score', better: 'higher' },
    uttTaKtau: { name: 'Utterance textual alignment Kendall tau', unit: 'score', better: 'higher' },
    sysTaMse: { name: 'System textual alignment MSE', unit: 'score', better: 'lower' },
    sysTaLcc: { name: 'System textual alignment LCC', unit: 'score', better: 'higher' },
    sysTaKtau: { name: 'System textual alignment Kendall tau', unit: 'score', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const csv = await fetchText(FEED);
    const lines = csv.split(/\r?\n/).filter((l) => l.trim().length > 0);
    const rows: LeaderboardRow[] = [];
    for (const line of lines) {
      const cells = line.split(',');
      const team = cells[0]?.trim();
      if (!team || !/^[BT]\d+$/i.test(team)) continue;
      // Columns 1..16: MQ utt (MSE,LCC,SRCC,KTAU), MQ sys (MSE,LCC,SRCC,KTAU), TA utt (MSE,LCC,SRCC,KTAU), TA sys (MSE,LCC,SRCC,KTAU)
      const score = num(cells[7]);
      if (score === undefined) continue;
      const metrics: Record<string, number> = {};
      const map: [string, number][] = [
        ['uttMqMse', 1],
        ['uttMqLcc', 2],
        ['uttMusicalQualitySrcc', 3],
        ['uttMqKtau', 4],
        ['sysMqMse', 5],
        ['sysMqLcc', 6],
        ['sysMqKtau', 8],
        ['uttTaMse', 9],
        ['uttTaLcc', 10],
        ['uttTextAlignmentSrcc', 11],
        ['uttTaKtau', 12],
        ['sysTaMse', 13],
        ['sysTaLcc', 14],
        ['sysTextAlignmentSrcc', 15],
        ['sysTaKtau', 16],
      ];
      for (const [k, idx] of map) {
        const v = num(cells[idx]);
        if (v !== undefined) metrics[k] = v;
      }
      rows.push({
        model: `AudioMOS 2025 Track 1 ${team}`,
        score,
        submitter: team,
        metrics,
      });
    }
    return rows;
  },
};

export default board;
