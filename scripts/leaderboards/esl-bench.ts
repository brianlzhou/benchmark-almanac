import type { Leaderboard, LeaderboardRow } from './types.ts';
import { cleanText, fetchArxivHtml, findTable, guardSnapshot, num } from '../lib/boards/np-ax5-tables.ts';

const ARXIV = '2604.02834';

const PARADIGM_HARNESS: Record<string, { model: string; harness: string }> = {
  'Theta General (GPT-5.4)': { model: 'GPT-5.4', harness: 'Theta General' },
  'Theta General': { model: 'GPT-5.4', harness: 'Theta General' },
  'Theta Expert (GPT-5.4)': { model: 'GPT-5.4', harness: 'Theta Expert' },
  'Theta Expert': { model: 'GPT-5.4', harness: 'Theta Expert' },
  'Theta Smart Expert': { model: 'GPT-5.4', harness: 'Theta Smart Expert' },
  'HippoRAG ( k = 10 )': { model: 'GPT-5.4', harness: 'HippoRAG (k=10)' },
  'HippoRAG ( k = 20 )': { model: 'GPT-5.4', harness: 'HippoRAG (k=20)' },
  'HippoRAG ( k = 50 )': { model: 'GPT-5.4', harness: 'HippoRAG (k=50)' },
};

function normModel(raw: string): { model: string; harness?: string } {
  const s = cleanText(raw);
  if (PARADIGM_HARNESS[s]) return PARADIGM_HARNESS[s];
  if (s === 'Sonnet 4.6') return { model: 'Claude Sonnet 4.6' };
  return { model: guardSnapshot(s) };
}

function keyOf(m: { model: string; harness?: string }): string {
  return `${m.model}::${m.harness ?? ''}`;
}

const board: Leaderboard = {
  benchmark: 'esl-bench',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: 'Main evaluation results by query dimension and difficulty tier (Tables 10 and 11) in ESL-Bench (arXiv:2604.02834, CC BY 4.0).',
  headline: 'Per-query accuracy (%) across 10,000 longitudinal health queries spanning 100 simulated user trajectories, five dimensions, and three difficulty tiers.',
  harnesses: 'system',
  parts: {
    lookup: { name: 'Lookup', unit: '%', better: 'higher', note: 'Lookup query accuracy (%) from Table 10.' },
    trend: { name: 'Trend', unit: '%', better: 'higher', note: 'Trend query accuracy (%) from Table 10.' },
    comparison: { name: 'Comparison', unit: '%', better: 'higher', note: 'Comparison query accuracy (%) from Table 10.' },
    anomaly: { name: 'Anomaly', unit: '%', better: 'higher', note: 'Anomaly detection query accuracy (%) from Table 10.' },
    explanation: { name: 'Explanation', unit: '%', better: 'higher', note: 'Causal explanation query accuracy (%) from Table 10.' },
    easy: { name: 'Easy', unit: '%', better: 'higher', note: 'Easy tier accuracy (%) from Table 11.' },
    medium: { name: 'Medium', unit: '%', better: 'higher', note: 'Medium tier accuracy (%) from Table 11.' },
    hard: { name: 'Hard', unit: '%', better: 'higher', note: 'Hard tier accuracy (%) from Table 11.' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const t10 = findTable(html, /Table\s+10\s*:.*Main results by dimension/i);
    const t11 = findTable(html, /Table\s+11\s*:.*Main results by difficulty tier/i);

    const tiers = new Map<string, { easy?: number; medium?: number; hard?: number }>();
    for (const r of t11.rows) {
      if (r.length < 5) continue;
      const m = cleanText(r[0]);
      if (!m || /^Method$/i.test(m)) continue;
      tiers.set(keyOf(normModel(m)), {
        easy: num(r[1]),
        medium: num(r[2]),
        hard: num(r[3]),
      });
    }

    const entries: LeaderboardRow[] = [];
    for (const r of t10.rows) {
      if (r.length < 8) continue;
      const raw = cleanText(r[0]);
      if (!raw || /^Method$/i.test(raw)) continue;
      const total = num(r[7]);
      if (total == null) continue;
      const nm = normModel(raw);
      const t = tiers.get(keyOf(nm));
      const metrics: Record<string, number> = {};
      const lookup = num(r[2]); if (lookup != null) metrics.lookup = lookup;
      const trend = num(r[3]); if (trend != null) metrics.trend = trend;
      const comparison = num(r[4]); if (comparison != null) metrics.comparison = comparison;
      const anomaly = num(r[5]); if (anomaly != null) metrics.anomaly = anomaly;
      const explanation = num(r[6]); if (explanation != null) metrics.explanation = explanation;
      if (t?.easy != null) metrics.easy = t.easy;
      if (t?.medium != null) metrics.medium = t.medium;
      if (t?.hard != null) metrics.hard = t.hard;
      entries.push({
        model: nm.model,
        ...(nm.harness ? { harness: nm.harness } : {}),
        score: total,
        metrics,
      });
    }
    return entries;
  },
};

export default board;
