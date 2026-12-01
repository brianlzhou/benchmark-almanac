// FrontierScience on Microsoft Foundry (Inspect AI 0-shot run). Publishes accuracy (scaled to %),
// benchmark run cost in USD, and token totals per model.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import {
  FOUNDRY_FEED,
  FOUNDRY_STATS,
  FOUNDRY_TERMS,
  FOUNDRY_URL,
  fetchFoundryEntries,
  foundryRowFromMetrics,
} from '../lib/boards/microsoft-foundry.ts';

const board: Leaderboard = {
  benchmark: 'frontierscience',
  host: 'Microsoft Foundry',
  url: FOUNDRY_URL,
  feed: `${FOUNDRY_FEED} (frontierscience/frontierscience_inspectai)`,
  terms: FOUNDRY_TERMS,
  headline: 'Zero-shot FrontierScience accuracy (%) evaluated via Inspect AI on Microsoft Foundry.',
  costPer: 'run',
  stats: FOUNDRY_STATS,
  async fetch(): Promise<LeaderboardRow[]> {
    const entries = await fetchFoundryEntries('frontierscience');
    const rows: LeaderboardRow[] = [];
    for (const e of entries) {
      const spec = e.annotations?.assetSpec;
      const m = spec?.metrics;
      if (!spec?.modelName || typeof m?.accuracy !== 'number' || !Number.isFinite(m.accuracy)) continue;
      rows.push(foundryRowFromMetrics(spec.modelName, m.accuracy * 100, m, undefined, '0-shot'));
    }
    if (rows.length < 20) throw new Error(`Expected at least 20 FrontierScience rows on Microsoft Foundry, got ${rows.length}`);
    return rows;
  },
};
export default board;
