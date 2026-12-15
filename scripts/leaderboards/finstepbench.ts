// FinStepBench: plain mean across StepFun's three published finance task suites (LiveSearch, CorporateValuation, DeepResearch).
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { sourceBoard } from '../lib/boards/finstepbench.ts';

const SUITE_KEY: Record<string, string> = {
  'FinStepBench - LiveSearch': 'liveSearch',
  'FinStepBench - CorporateValuation': 'corporateValuation',
  'FinStepBench - DeepResearch': 'deepResearch',
};

const board: Leaderboard = {
  benchmark: 'finstepbench',
  static: 'paper',
  url: sourceBoard.url,
  feed: sourceBoard.feed,
  headline: 'Plain mean of the three FinStepBench suite percentages (LiveSearch, CorporateValuation and DeepResearch).',
  terms: sourceBoard.terms,
  aliases: sourceBoard.aliases,
  parts: {
    liveSearch: { name: 'LiveSearch', group: 'Suite' },
    corporateValuation: { name: 'CorporateValuation', group: 'Suite' },
    deepResearch: { name: 'DeepResearch', group: 'Suite' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const raw = await sourceBoard.fetch();
    const grouped = new Map<string, { model: string; setting?: string; metrics: Record<string, number> }>();
    for (const r of raw) {
      const [suiteName, effort] = (r.setting ?? '').split(';').map((s) => s.trim());
      const key = SUITE_KEY[suiteName];
      if (!key) continue;
      const gk = `${r.model}|${effort ?? ''}`;
      const entry = grouped.get(gk) ?? { model: r.model, setting: effort || undefined, metrics: {} };
      entry.metrics[key] = r.score;
      grouped.set(gk, entry);
    }
    const rows: LeaderboardRow[] = [];
    for (const entry of grouped.values()) {
      const vals = Object.values(entry.metrics);
      if (vals.length === 3) {
        const score = Math.round((vals.reduce((a, b) => a + b, 0) / 3) * 100) / 100;
        rows.push({ model: entry.model, setting: entry.setting, score, metrics: entry.metrics });
      }
    }
    if (!rows.length) throw new Error('FinStepBench combined rows missing');
    return rows;
  },
};

export default board;
