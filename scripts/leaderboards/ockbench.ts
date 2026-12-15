import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, parseLtxTables, firstNum, guardSnapshot, isRefRow, round } from '../lib/boards/pb2-ax8-tables.ts';

const ARXIV = '2511.05722';

// Paper v3 is dated 03 Jun 2026 (pre-Aug 2026), citing DeepSeek-V4 accessed 2026-05-06.
// Qwen3-235B-A23B is a paper typo for Qwen3-235B-A22B without variant specification.
const MODEL_MAP: Record<string, string> = {
  'DeepSeek-v4-flash': 'DeepSeek-V4-Flash',
  'DeepSeek-v4-pro': 'DeepSeek-V4-Pro',
  'Qwen3-235B-A23B': 'Qwen3-235B-A22B (variant unspecified)',
};

export default {
  benchmark: 'ockbench',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from OckBench (arXiv:${ARXIV}) HTML Table 4, licensed under CC BY 4.0.`,
  costPer: 'run',
  headline: 'OckBench composite OckScore balancing accuracy and output token efficiency across 200 coding, science, and math tasks from Table 4, with per-domain accuracies in parts, overall accuracy and per-domain average output tokens in stats, average full-output tokens in tokens, and 200-item output cost (USD) in cost.',
  parts: {
    coding: { name: 'Coding Accuracy', unit: '%', group: 'Domain' },
    science: { name: 'Science Accuracy', unit: '%', group: 'Domain' },
    math: { name: 'Math Accuracy', unit: '%', group: 'Domain' },
  },
  stats: {
    overallAccuracy: { name: 'Overall Accuracy', unit: '%', better: 'higher' },
    codingTokens: { name: 'Coding Average Output Tokens', unit: 'tokens', better: 'lower' },
    scienceTokens: { name: 'Science Average Output Tokens', unit: 'tokens', better: 'lower' },
    mathTokens: { name: 'Math Average Output Tokens', unit: 'tokens', better: 'lower' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const t = parseLtxTables(html).find(
      (x) => /Table 4\b/i.test(x.caption) && /Full OckBench Leaderboard/i.test(x.caption),
    );
    if (!t) throw new Error('ockbench: Table 4 not found');

    const rows: LeaderboardRow[] = [];
    for (const r of t.rows.slice(2)) {
      const raw = (r[0] ?? '').trim();
      if (!raw || isRefRow(raw)) continue;

      const codingAcc = firstNum(r[2]);
      const codingTok = firstNum(r[3]);
      const scienceAcc = firstNum(r[4]);
      const scienceTok = firstNum(r[5]);
      const mathAcc = firstNum(r[6]);
      const mathTok = firstNum(r[7]);
      const overallAcc = firstNum(r[8]);
      const overallTok = firstNum(r[9]);
      const cost = firstNum(r[10]);
      const ockScore = firstNum(r[11]);
      if (ockScore === undefined) continue;

      let baseName = raw;
      let setting: string | undefined;
      const parenM = raw.match(/^(.+?)\s*\(([^)]+)\)$/);
      if (parenM) {
        baseName = parenM[1].trim();
        setting = parenM[2].trim();
      }
      const mapped = MODEL_MAP[baseName] ?? baseName;
      const model = guardSnapshot(mapped);

      const metrics: Record<string, number> = {};
      if (codingAcc !== undefined) metrics.coding = round(codingAcc, 1);
      if (scienceAcc !== undefined) metrics.science = round(scienceAcc, 1);
      if (mathAcc !== undefined) metrics.math = round(mathAcc, 1);
      if (overallAcc !== undefined) metrics.overallAccuracy = round(overallAcc, 1);
      if (codingTok !== undefined) metrics.codingTokens = round(codingTok, 0);
      if (scienceTok !== undefined) metrics.scienceTokens = round(scienceTok, 0);
      if (mathTok !== undefined) metrics.mathTokens = round(mathTok, 0);

      const row: LeaderboardRow = {
        model,
        score: round(ockScore, 1),
        metrics,
      };
      if (setting) row.setting = setting;
      if (cost !== undefined) row.cost = round(cost, 2);
      if (overallTok !== undefined) row.tokens = round(overallTok, 0);
      rows.push(row);
    }

    if (rows.length < 30) throw new Error(`ockbench: expected >=30 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
