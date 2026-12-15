import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, parseLtxTables, firstNum, guardSnapshot, isRefRow, round } from '../lib/boards/pb2-ax8-tables.ts';

const ARXIV = '2510.09517';

// Paper v2 is dated 02 Jul 2026 (pre-Aug 2026), so DeepSeek-V4-Pro is the April 2026 release.
const MODEL_MAP: Record<string, { model: string; setting?: string }> = {
  'Qwen-3.6-Plus': { model: 'Qwen 3.6 Plus' },
  'Doubao-Seed-2.0-Pro': { model: 'Doubao-Seed-2.0 Pro' },
  'DeepSeek-V3.2-thinking': { model: 'DeepSeek-V3.2', setting: 'Thinking' },
  'Llama-4-Maverick-17B': { model: 'Llama 4 Maverick' },
};

export default {
  benchmark: 'stateval',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from StatEval (arXiv:${ARXIV}, arXiv.org perpetual non-exclusive license) HTML Tables 1 and 2.`,
  headline: 'StatEval unweighted mean accuracy (%) across the Foundational Knowledge dataset (Table 1) and Statistical Research dataset (Table 2), with dataset means, Graduate and Undergraduate domain scores, and Research difficulty scores in parts.',
  parts: {
    foundationalMean: { name: 'Foundational Knowledge Mean', group: 'Dataset' },
    researchMean: { name: 'Statistical Research Mean', group: 'Dataset' },
    gradProb: { name: 'Graduate Probability', group: 'Foundational' },
    gradStat: { name: 'Graduate Statistics', group: 'Foundational' },
    gradMl: { name: 'Graduate Machine Learning', group: 'Foundational' },
    gradMean: { name: 'Graduate Mean', group: 'Foundational' },
    undergradProb: { name: 'Undergraduate Probability', group: 'Foundational' },
    undergradStat: { name: 'Undergraduate Statistics', group: 'Foundational' },
    undergradMl: { name: 'Undergraduate Machine Learning', group: 'Foundational' },
    undergradMean: { name: 'Undergraduate Mean', group: 'Foundational' },
    researchEasy: { name: 'Research Easy', group: 'Research Difficulty' },
    researchMedium: { name: 'Research Medium', group: 'Research Difficulty' },
    researchHard: { name: 'Research Hard', group: 'Research Difficulty' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const tables = parseLtxTables(html);
    const t1 = tables.find((x) => /Table 1\b/i.test(x.caption) && /Foundational knowledge/i.test(x.caption));
    const t2 = tables.find((x) => /Table 2\b/i.test(x.caption) && /Statistical research/i.test(x.caption));
    if (!t1 || !t2) throw new Error('stateval: Tables 1 or 2 not found');

    const resByModel = new Map<string, { easy?: number; med?: number; hard?: number; mean?: number }>();
    for (const r of t2.rows.slice(2)) {
      const raw = (r[0] ?? '').trim();
      if (!raw || isRefRow(raw) || /Models$/i.test(raw)) continue;
      const mean = firstNum(r[4]);
      if (mean === undefined) continue;
      resByModel.set(raw, {
        easy: firstNum(r[1]),
        med: firstNum(r[2]),
        hard: firstNum(r[3]),
        mean,
      });
    }

    const rows: LeaderboardRow[] = [];
    for (const r of t1.rows.slice(2)) {
      const raw = (r[0] ?? '').trim();
      if (!raw || isRefRow(raw) || /Models$/i.test(raw)) continue;
      const foundMean = firstNum(r[9]);
      const res = resByModel.get(raw);
      if (foundMean === undefined || res?.mean === undefined) continue;

      const combined = round((foundMean + res.mean) / 2, 2);
      const metrics: Record<string, number> = {
        foundationalMean: round(foundMean, 2),
        researchMean: round(res.mean, 2),
      };
      const fKeys = [
        'gradProb',
        'gradStat',
        'gradMl',
        'gradMean',
        'undergradProb',
        'undergradStat',
        'undergradMl',
        'undergradMean',
      ] as const;
      fKeys.forEach((k, idx) => {
        const v = firstNum(r[idx + 1]);
        if (v !== undefined) metrics[k] = round(v, 2);
      });
      if (res.easy !== undefined) metrics.researchEasy = round(res.easy, 2);
      if (res.med !== undefined) metrics.researchMedium = round(res.med, 2);
      if (res.hard !== undefined) metrics.researchHard = round(res.hard, 2);

      const mapped = MODEL_MAP[raw] ?? { model: raw };
      const row: LeaderboardRow = {
        model: guardSnapshot(mapped.model),
        score: combined,
        metrics,
      };
      if (mapped.setting) row.setting = mapped.setting;
      rows.push(row);
    }

    if (rows.length < 8) throw new Error(`stateval: expected 8 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
