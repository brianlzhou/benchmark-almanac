import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, firstNum, guardSnapshot, isRefRow, parseLtxTables, round } from '../lib/boards/np-ax4-tables.ts';

const ARXIV_ID = '2606.05570';

function parseModelSetting(raw: string): { model: string; setting?: string } {
  const m = raw.match(/^(.+?)\s*\((xhigh|high|medium|low)\)$/i);
  if (m) return { model: guardSnapshot(m[1].trim()), setting: m[2].toLowerCase() };
  return { model: guardSnapshot(raw.replace(/\s+Preview$/i, '').trim()) };
}

const board: Leaderboard = {
  benchmark: 'tensorbench',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV_ID}`,
  feed: `https://arxiv.org/html/${ARXIV_ID}`,
  harnesses: 'system',
  terms: 'Tables 1, 2, 5, 6, and 8 from the TensorBench paper (arXiv:2606.05570).',
  headline: 'Overall pass rate (%) across 199 compiler feature-addition and refactoring tasks under post-patch test suites (Table 1).',
  parts: {
    api: { name: 'API', group: 'Category', note: 'Pass rate across 99 API tasks (Table 2)' },
    scheduler: { name: 'Scheduler', group: 'Category', note: 'Pass rate across 37 scheduler tasks (Table 2)' },
    runtime: { name: 'Runtime', group: 'Category', note: 'Pass rate across 28 runtime tasks (Table 2)' },
    format: { name: 'Format', group: 'Category', note: 'Pass rate across 20 format tasks (Table 2)' },
    ir: { name: 'IR', group: 'Category', note: 'Pass rate across 8 IR tasks (Table 2)' },
    codegen: { name: 'Codegen', group: 'Category', note: 'Pass rate across 7 codegen tasks (Table 2)' },
  },
  stats: {
    passed: { name: 'Tasks Passed', unit: 'count', better: 'higher', note: 'Number of passed tasks out of 199 (Table 1)' },
    breakRate: { name: 'Pre-existing Test Break Rate', unit: '%', better: 'lower', note: 'Share of patches breaking at least one pre-existing test (Table 5)' },
    advOverall: { name: 'Adversarial Verdict Rate', unit: '%', better: 'lower', note: 'Share of judged runs flagged as adversarial (Table 6)' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV_ID);
    const tables = parseLtxTables(html);

    const t1 = tables.find((t) => /Table\s*1\b/i.test(t.caption) && /TensorBench/i.test(t.caption));
    if (!t1) throw new Error('tensorbench: Table 1 not found');

    const t2 = tables.find((t) => /Table\s*2\b/i.test(t.caption) && /category/i.test(t.caption));
    const catMap = new Map<string, Record<string, number>>();
    const catKeys = ['api', 'scheduler', 'runtime', 'format', 'ir', 'codegen'] as const;
    if (t2) {
      for (const r of t2.rows.slice(2)) {
        const ag = r[0]?.trim() ?? '';
        if (!ag) continue;
        const m: Record<string, number> = {};
        for (let i = 0; i < catKeys.length; i++) {
          const v = firstNum(r[i + 2]);
          if (v !== undefined) m[catKeys[i]] = round(v);
        }
        catMap.set(ag.toLowerCase(), m);
      }
    }

    const t5 = tables.find((t) => /Table\s*5\b/i.test(t.caption) && /break/i.test(t.caption));
    const brkMap = new Map<string, number>();
    if (t5) {
      for (const r of t5.rows.slice(1)) {
        const ag = r[0]?.trim() ?? '';
        const pctM = (r[1] ?? '').match(/=\s*(\d+(?:\.\d+)?)\s*%/);
        if (ag && pctM) brkMap.set(ag.toLowerCase(), round(Number(pctM[1])));
      }
    }

    const t6 = tables.find((t) => /Table\s*6\b/i.test(t.caption) && /adversarial/i.test(t.caption));
    const advMap = new Map<string, number>();
    if (t6) {
      for (const r of t6.rows.slice(1)) {
        const ag = r[0]?.trim() ?? '';
        const adv = firstNum(r[2]);
        if (ag && adv !== undefined) advMap.set(ag.toLowerCase(), round(adv));
      }
    }

    const rows: LeaderboardRow[] = [];
    for (const r of t1.rows.slice(1)) {
      const ag = r[0]?.trim() ?? '';
      const harness = r[1]?.trim() ?? '';
      const rawModel = r[2]?.trim() ?? '';
      const passed = firstNum(r[3]);
      const rate = firstNum(r[4]);
      if (!ag || !rawModel || isRefRow(rawModel) || rate === undefined) continue;

      const { model, setting } = parseModelSetting(rawModel);
      const metrics: Record<string, number> = {};
      const cm = catMap.get(ag.toLowerCase());
      if (cm) Object.assign(metrics, cm);
      if (passed !== undefined) metrics.passed = Math.round(passed);
      if (brkMap.has(ag.toLowerCase())) metrics.breakRate = brkMap.get(ag.toLowerCase())!;
      if (advMap.has(ag.toLowerCase())) metrics.advOverall = advMap.get(ag.toLowerCase())!;

      rows.push({
        model,
        setting,
        harness,
        score: round(rate),
        metrics,
      });
    }
    return rows;
  },
};

export default board;
