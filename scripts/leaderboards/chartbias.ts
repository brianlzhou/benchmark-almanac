import type { Leaderboard, LeaderboardRow } from './types.ts';
import {
  fetchArxivHtml,
  parseLtxTables,
  firstNum,
  guardSnapshot,
  isRefRow,
  round,
} from '../lib/boards/pb2-ax9-tables.ts';

const ARXIV = '2609.26210';

const MODEL_MAP: Record<string, string> = {
  'Gemini-3-flash': 'Gemini 3 Flash',
  'Claude-4-Sonnet': 'Claude Sonnet 4',
  'Llama-3.2-11B': 'Llama 3.2 11B',
  'DeepSeek-VL-7B': 'DeepSeek-VL-7B-Chat',
  'DeepSeek-VL-1.3B': 'DeepSeek-VL-1.3B-Chat',
};

export default {
  benchmark: 'chartbias',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from ChartBias (arXiv:${ARXIV}) HTML Table 2, licensed under CC BY 4.0.`,
  headline:
    'Unweighted mean share of counterfactual demographic pairs with semantic dissimilarity above 0.10 (%, lower is better) across all six sensitive attributes in Table 2, with per-attribute shift rates in parts and mean semantic dissimilarity in stats.',
  parts: {
    race: { name: 'Race', group: 'Sensitive Attribute' },
    income: { name: 'Income', group: 'Sensitive Attribute' },
    age: { name: 'Age', group: 'Sensitive Attribute' },
    gender: { name: 'Gender', group: 'Sensitive Attribute' },
    religion: { name: 'Religion', group: 'Sensitive Attribute' },
    immigration: { name: 'Immigration', group: 'Sensitive Attribute' },
  },
  stats: {
    meanDissimilarity: {
      name: 'Mean Semantic Dissimilarity',
      unit: 'score',
      better: 'lower',
      note: 'Unweighted mean pairwise semantic dissimilarity across all six sensitive attributes.',
    },
    raceDiss: { name: 'Race Dissimilarity', unit: 'score', better: 'lower' },
    incomeDiss: { name: 'Income Dissimilarity', unit: 'score', better: 'lower' },
    ageDiss: { name: 'Age Dissimilarity', unit: 'score', better: 'lower' },
    genderDiss: { name: 'Gender Dissimilarity', unit: 'score', better: 'lower' },
    religionDiss: { name: 'Religion Dissimilarity', unit: 'score', better: 'lower' },
    immigrationDiss: { name: 'Immigration Dissimilarity', unit: 'score', better: 'lower' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const t = parseLtxTables(html).find(
      (x) => /Table 2:/i.test(x.caption) && /Narrative shift/i.test(x.caption),
    );
    if (!t) throw new Error('chartbias: Table 2 not found');

    const attrs = [
      { key: 'race', dissKey: 'raceDiss', col: 1 },
      { key: 'income', dissKey: 'incomeDiss', col: 4 },
      { key: 'age', dissKey: 'ageDiss', col: 7 },
      { key: 'gender', dissKey: 'genderDiss', col: 10 },
      { key: 'religion', dissKey: 'religionDiss', col: 13 },
      { key: 'immigration', dissKey: 'immigrationDiss', col: 16 },
    ] as const;

    const rows: LeaderboardRow[] = [];
    for (const r of t.rows.slice(2)) {
      const raw = (r[0] ?? '').trim();
      if (!raw || isRefRow(raw)) continue;

      const shifts: number[] = [];
      const disses: number[] = [];
      const metrics: Record<string, number> = {};

      for (const a of attrs) {
        const diss = firstNum(r[a.col]);
        const pct = firstNum(r[a.col + 1]);
        if (pct !== undefined) {
          shifts.push(pct);
          metrics[a.key] = round(pct, 2);
        }
        if (diss !== undefined) {
          disses.push(diss);
          metrics[a.dissKey] = round(diss, 2);
        }
      }
      if (shifts.length !== 6) continue;

      const score = round(shifts.reduce((s, v) => s + v, 0) / shifts.length, 2);
      if (disses.length === 6) {
        metrics.meanDissimilarity = round(disses.reduce((s, v) => s + v, 0) / disses.length, 3);
      }

      rows.push({
        model: guardSnapshot(MODEL_MAP[raw] ?? raw, { postAug2026: true }),
        score,
        metrics,
      });
    }

    if (rows.length < 12) throw new Error(`chartbias: expected >=12 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
