// VeriTaS (arXiv:2601.08611, ACL 2026 Best Resource Paper): The First Dynamic Benchmark for Multimodal Automated
// Fact-Checking. Reads the live official API for the latest quarterly VeriTaS Challenge release.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchJson } from '../lib/util.ts';

const PAGE = 'https://veritas.mai.informatik.tu-darmstadt.de/leaderboard';
const FEED = 'https://veritas.mai.informatik.tu-darmstadt.de/api/leaderboard/entries';

interface VeritasEntry {
  method?: string;
  authors?: string | null;
  date?: string;
  mse?: number;
  mae?: number;
  three_bin?: number;
  seven_bin?: number;
}

const board: Leaderboard = {
  benchmark: 'veritas',
  url: PAGE,
  feed: FEED,
  terms: 'Official VeriTaS Challenge public leaderboard API hosted by Multimodal AI Lab at TU Darmstadt.',
  harnesses: 'system',
  stats: {
    mae: { name: 'Mean Absolute Error', unit: 'score', better: 'lower' },
    threeBin: { name: '3-bin accuracy', unit: '%', better: 'higher' },
    sevenBin: { name: '7-bin accuracy', unit: '%', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const entries = await fetchJson<VeritasEntry[]>(FEED);
    const rows: LeaderboardRow[] = [];

    for (const e of entries) {
      const raw = e.method?.trim();
      if (!raw || typeof e.mse !== 'number' || !Number.isFinite(e.mse)) continue;

      let model = raw;
      let harness: string | undefined;
      let setting: string | undefined;

      const wrapped = raw.match(/^(.+?)\s+w\/\s+(.+)$/);
      if (wrapped && !/web search/i.test(wrapped[2])) {
        harness = wrapped[1].trim();
        model = wrapped[2].trim();
      } else if (/\bw\/\s+Web Search$/i.test(raw)) {
        model = raw.replace(/\s+w\/\s+Web Search$/i, '').trim();
        setting = 'With web search';
      } else if (/\bw\/o\s+Web Search$/i.test(raw)) {
        model = raw.replace(/\s+w\/o\s+Web Search$/i, '').trim();
        setting = 'Without web search';
      }

      const metrics: Record<string, number> = {};
      if (typeof e.mae === 'number' && Number.isFinite(e.mae)) metrics.mae = Math.round(e.mae * 10000) / 10000;
      if (typeof e.three_bin === 'number' && Number.isFinite(e.three_bin)) metrics.threeBin = Math.round(e.three_bin * 1000) / 10;
      if (typeof e.seven_bin === 'number' && Number.isFinite(e.seven_bin)) metrics.sevenBin = Math.round(e.seven_bin * 1000) / 10;

      rows.push({
        model,
        ...(harness ? { harness } : {}),
        ...(setting ? { setting } : {}),
        ...(e.authors ? { submitter: e.authors } : {}),
        ...(e.date && /^\d{4}-\d\d-\d\d$/.test(e.date) ? { date: e.date } : {}),
        score: Math.round(e.mse * 10000) / 10000,
        metrics,
      });
    }

    if (rows.length < 5) throw new Error(`VeriTaS parsed only ${rows.length} rows`);
    return rows;
  },
};

export default board;
