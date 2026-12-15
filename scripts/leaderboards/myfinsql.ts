// The source reports no overall score. The headline is the plain mean of the 4 evaluation splits, computed by this importer.
// MyFinSQL tests Malay and English text-to-SQL execution accuracy on Malaysian financial statistics.
// Reads results/summary.json from the official repository and averages Test EN, Test MS, Held-out EN, and Held-out MS.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchJson } from '../lib/util.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';

const FEED = 'https://raw.githubusercontent.com/sasateguh/myfinsql/main/results/summary.json';

interface SplitAcc {
  acc: number;
}
interface ModelEntry {
  model?: string;
  label: string;
  splits: {
    dev?: { en?: SplitAcc; ms?: SplitAcc };
    test?: { en?: SplitAcc; ms?: SplitAcc };
    test_heldout?: { en?: SplitAcc; ms?: SplitAcc };
  };
}

const pct = (v: number) => Number((v * 100).toFixed(4));

const board: Leaderboard = {
  benchmark: 'myfinsql',
  url: 'https://github.com/sasateguh/myfinsql',
  feed: FEED,
  terms: 'The MyFinSQL repository uses the MIT License at https://github.com/sasateguh/myfinsql/blob/main/LICENSE.',
  headline: 'The repository reports no overall score, so this is the plain mean of Test EN, Test MS, Held-out EN, and Held-out MS execution accuracy.',
  parts: {
    testEn: { name: 'Test EN', group: 'Public test', unit: '%' },
    testMs: { name: 'Test MS', group: 'Public test', unit: '%' },
    heldoutEn: { name: 'Held-out EN', group: 'Private holdout', unit: '%' },
    heldoutMs: { name: 'Held-out MS', group: 'Private holdout', unit: '%' },
    devEn: { name: 'Dev EN', group: 'Development', unit: '%' },
    devMs: { name: 'Dev MS', group: 'Development', unit: '%' },
  },
  async fetch() {
    const data = await fetchJson<{ models: ModelEntry[]; generated?: string }>(FEED);
    if (!Array.isArray(data?.models)) throw new Error('MyFinSQL models array missing');
    const date = data.generated?.slice(0, 10);
    const rows: LeaderboardRow[] = [];
    for (const m of data.models) {
      const te = m.splits?.test?.en?.acc;
      const tm = m.splits?.test?.ms?.acc;
      const he = m.splits?.test_heldout?.en?.acc;
      const hm = m.splits?.test_heldout?.ms?.acc;
      if (te === undefined || tm === undefined || he === undefined || hm === undefined) continue;
      const testEn = pct(te);
      const testMs = pct(tm);
      const heldoutEn = pct(he);
      const heldoutMs = pct(hm);
      const score = Number(((testEn + testMs + heldoutEn + heldoutMs) / 4).toFixed(4));
      const metrics: Record<string, number> = { testEn, testMs, heldoutEn, heldoutMs };
      if (m.splits?.dev?.en?.acc !== undefined) metrics.devEn = pct(m.splits.dev.en.acc);
      if (m.splits?.dev?.ms?.acc !== undefined) metrics.devMs = pct(m.splits.dev.ms.acc);
      rows.push({
        model: m.model?.endsWith('-latest') ? `${m.label} (snapshot unspecified)` : m.label,
        score,
        setting: 'Oracle tables, one SQL query, EN schema',
        ...(date && /^\d{4}-\d{2}-\d{2}$/.test(date) ? { date } : {}),
        metrics,
      });
    }
    return checked(rows, 7);
  },
};

export default board;
