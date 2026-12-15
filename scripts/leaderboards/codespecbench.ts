import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, firstNum, guardSnapshot, isRefRow, parseLtxTables, round } from '../lib/boards/np-ax5-tables.ts';

const board: Leaderboard = {
  benchmark: 'codespecbench',
  static: 'paper',
  url: 'https://arxiv.org/abs/2604.12268',
  feed: 'https://arxiv.org/html/2604.12268',
  terms: 'Tables 4 and 7 from the CodeSpecBench paper (arXiv:2604.12268, CC BY 4.0).',
  headline: 'Mean strict specification pass rate (%) averaged across CodeSpecBench-Func (2,347 tasks) and CodeSpecBench-Repo (500 issues).',
  parts: {
    funcStrict: 'Func Strict Pass',
    repoStrict: 'Repo Strict Pass',
  },
  stats: {
    funcRuntimeErrorShare: { name: 'Runtime errors among failed Func cases', unit: '%', note: 'Table 7 uses failed function-level test cases as the denominator.' },
    funcFractional: { name: 'Func Fractional Pass', unit: '%', better: 'higher' },
    repoFractional: { name: 'Repo Fractional Pass', unit: '%', better: 'higher' },
    funcCorrect: { name: 'Func Correctness', unit: '%', better: 'higher' },
    funcComplete: { name: 'Func Completeness', unit: '%', better: 'higher' },
    repoCorrect: { name: 'Repo Correctness', unit: '%', better: 'higher' },
    repoComplete: { name: 'Repo Completeness', unit: '%', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml('2604.12268');
    const tables = parseLtxTables(html);
    const t = tables.find((x) => /Table\s+4\b/i.test(x.caption) && /Specification generation results on Func and Repo/i.test(x.caption));
    if (!t) throw new Error('CodeSpecBench Table 4 not found');

    // Count how many times each model appears so only dual-mode models get a setting tag
    const counts = new Map<string, number>();
    for (const r of t.rows.slice(2)) {
      const name = r[0]?.trim() ?? '';
      if (!name || /^(?:Open-Weight|Proprietary)\s+Models$/i.test(name) || isRefRow(name)) continue;
      if (firstNum(r[4]) === undefined || firstNum(r[8]) === undefined) continue;
      counts.set(name.toLowerCase(), (counts.get(name.toLowerCase()) ?? 0) + 1);
    }

    const failures = tables.find((x) => /^Table 7\b/.test(x.caption) && x.rows[0]?.[0] === 'Error Type');
    const runtime = failures?.rows.find((r) => r[0] === 'Runtime Errors');

    const rows: LeaderboardRow[] = [];
    for (const r of t.rows.slice(2)) {
      const rawName = r[0]?.trim() ?? '';
      if (!rawName || /^(?:Open-Weight|Proprietary)\s+Models$/i.test(rawName) || isRefRow(rawName)) continue;
      const reason = r[1]?.trim() ?? '';
      const funcCorrect = firstNum(r[2]);
      const funcComplete = firstNum(r[3]);
      const funcStrict = firstNum(r[4]);
      const funcFractional = firstNum(r[5]);
      const repoCorrect = firstNum(r[6]);
      const repoComplete = firstNum(r[7]);
      const repoStrict = firstNum(r[8]);
      const repoFractional = firstNum(r[9]);
      if (funcStrict === undefined || repoStrict === undefined) continue;

      const isDual = (counts.get(rawName.toLowerCase()) ?? 0) > 1;
      const setting = isDual ? (/✓/.test(reason) ? 'thinking' : 'non-thinking') : undefined;
      const mapped = /^QWQ-32B$/i.test(rawName) ? 'QwQ-32B' : rawName;
      const col = failures?.rows[0].indexOf(rawName) ?? -1;
      const runtimePercent = !isDual && col > 0 ? runtime?.[col]?.match(/^(\d+(?:\.\d+)?)%$/) : undefined;
      rows.push({
        model: guardSnapshot(mapped),
        ...(setting ? { setting } : {}),
        score: round((funcStrict + repoStrict) / 2, 2),
        metrics: {
          ...(runtimePercent ? { funcRuntimeErrorShare: Number(runtimePercent[1]) } : {}),
          funcStrict,
          repoStrict,
          ...(funcFractional !== undefined ? { funcFractional } : {}),
          ...(repoFractional !== undefined ? { repoFractional } : {}),
          ...(funcCorrect !== undefined ? { funcCorrect } : {}),
          ...(funcComplete !== undefined ? { funcComplete } : {}),
          ...(repoCorrect !== undefined ? { repoCorrect } : {}),
          ...(repoComplete !== undefined ? { repoComplete } : {}),
        },
      });
    }
    return rows;
  },
};

export default board;
