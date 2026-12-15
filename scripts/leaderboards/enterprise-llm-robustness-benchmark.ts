import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, parseLtxSpanTables, firstNum, guardSnapshot, isRefRow, round } from '../lib/boards/np-ax7-tables.ts';

const ARXIV = '2601.06341';

const MODEL_MAP: Record<string, string> = {
  'Mistral Small 3.2 24B': 'Mistral Small 3.2',
  'Llama 3.1 8B': 'Llama-3.1-8B-Instruct',
  'Gemma 3 12B': 'Gemma 3 12B',
  'Gemma 3 4B': 'Gemma 3 4B',
};

export default {
  benchmark: 'enterprise-llm-robustness-benchmark',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from Enterprise LLM Robustness Benchmark (arXiv:${ARXIV}, CC BY-NC-ND 4.0) HTML Table 2.`,
  headline: 'Enterprise LLM Robustness Benchmark overall consistency score (%) averaged over five runs across six perturbation categories from Table 2, with content and quality deltas in stats.',
  parts: {
    baseline: 'Baseline',
    general: 'General',
    positional: 'Positional',
    format: 'Format',
    multilingual: 'Multilingual',
    crosslingual: 'Crosslingual',
  },
  stats: {
    overallStd: { name: 'Overall score SD', unit: '%', note: 'Standard deviation in percentage points across five runs.' },
    contentDeltaStd: { name: 'Content delta SD', unit: '%', note: 'Standard deviation in percentage points across five runs.' },
    qualityDeltaStd: { name: 'Quality delta SD', unit: '%', note: 'Standard deviation in percentage points across five runs.' },
    baselineStd: { name: 'Baseline SD', unit: '%', note: 'Standard deviation in percentage points across five runs.' },
    generalStd: { name: 'General SD', unit: '%', note: 'Standard deviation in percentage points across five runs.' },
    positionalStd: { name: 'Positional SD', unit: '%', note: 'Standard deviation in percentage points across five runs.' },
    formatStd: { name: 'Format SD', unit: '%', note: 'Standard deviation in percentage points across five runs.' },
    multilingualStd: { name: 'Multilingual SD', unit: '%', note: 'Standard deviation in percentage points across five runs.' },
    crosslingualStd: { name: 'Crosslingual SD', unit: '%', note: 'Standard deviation in percentage points across five runs.' },
    contentDelta: { name: 'Content Delta', unit: '%', better: 'lower' },
    qualityDelta: { name: 'Quality Delta', unit: '%', better: 'lower' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const t = parseLtxSpanTables(html).find((x) => /Table 2\b/i.test(x.caption) && /Overall Scores/i.test(x.caption));
    if (!t) throw new Error('enterprise-llm-robustness-benchmark: Table 2 not found');
    const rows: LeaderboardRow[] = [];
    for (const r of t.rows.slice(2)) {
      const raw = (r[0] ?? '').trim();
      if (!raw || isRefRow(raw)) continue;
      const overall = firstNum(r[2]);
      if (overall === undefined) continue;
      const metrics: Record<string, number> = {};
      const cd = firstNum(r[3]); if (cd !== undefined) metrics.contentDelta = round(cd, 2);
      const qd = firstNum(r[4]); if (qd !== undefined) metrics.qualityDelta = round(qd, 2);
      const partKeys = ['baseline', 'general', 'positional', 'format', 'multilingual', 'crosslingual'] as const;
      for (let i = 0; i < partKeys.length; i++) {
        const v = firstNum(r[5 + i]);
        if (v !== undefined) metrics[partKeys[i]] = round(v, 2);
      }
      const columns = ['overall', 'contentDelta', 'qualityDelta', ...partKeys];
      for (const [i, key] of columns.entries()) {
        const pair = r[2 + i]?.match(/^\d+(?:\.\d+)?\s*±\s*(\d+(?:\.\d+)?)$/);
        if (!pair) throw new Error('Expected a mean and standard deviation for ' + raw + ' ' + key);
        metrics[key + 'Std'] = Number(pair[1]);
      }
      rows.push({
        model: guardSnapshot(MODEL_MAP[raw] ?? raw),
        score: round(overall, 2),
        trials: 5,
        metrics,
      });
    }
    if (rows.length < 10) throw new Error(`enterprise-llm-robustness-benchmark: expected >=10 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
