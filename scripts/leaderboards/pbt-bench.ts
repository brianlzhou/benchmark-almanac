import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, parseLtxTables, firstNum, round } from '../lib/boards/np-ax4-tables.ts';

const ARXIV_ID = '2605.15229';

const MODEL_MAP: Record<string, string> = {
  'sonnet 4.6': 'Claude Sonnet 4.6',
  'opus 4.8': 'Claude Opus 4.8',
  'qwen 3.6 plus': 'Qwen3.6-Plus',
  'glm 5.1': 'GLM-5.1',
  'deepseek v3.2': 'DeepSeek-V3.2',
};

function parseValPm(cell: string | undefined): { val: number; hw?: number } | undefined {
  if (!cell) return undefined;
  const val = firstNum(cell);
  if (val === undefined) return undefined;
  const pm = cell.match(/±\s*([0-9.]+)/);
  const hw = pm ? Number(pm[1]) : undefined;
  return { val, ...(hw !== undefined && Number.isFinite(hw) ? { hw } : {}) };
}

const board: Leaderboard = {
  benchmark: 'pbt-bench',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV_ID}`,
  feed: `https://arxiv.org/html/${ARXIV_ID}`,
  terms: 'Table 1(a) PBT mode bug recall (%) with 95% bootstrap confidence intervals across all 100 PBT-Bench problems (the benchmark leading metric), joined with Table 1(b) diagnostic baseline recall and Table 4 L1 through L3 difficulty breakdowns, with subset results and run counts from Tables 2 and 6.',
  harnesses: 'system',
  parts: {
    l1: { name: 'Difficulty L1 Recall', unit: '%', better: 'higher' },
    l2: { name: 'Difficulty L2 Recall', unit: '%', better: 'higher' },
    l3: { name: 'Difficulty L3 Recall', unit: '%', better: 'higher' },
  },
  stats: {
    allFilesProblems: { name: 'Problems with a test file in every run and condition', unit: 'count' },
    allFilesRecall: { name: 'PBT recall on problems with files in every condition', unit: '%', better: 'higher', note: 'Table 2 restricts each model to problems with a test file from every run of all three conditions.' },
    fGe1: { name: 'Problems with >=1 Bug Found', unit: '%', better: 'higher' },
    perfect: { name: 'All Bugs Found (Perfect)', unit: '%', better: 'higher' },
    turns: { name: 'Mean Turns per Problem', unit: 'count', better: 'lower' },
    baselineRecall: { name: 'Diagnostic Baseline Recall', unit: '%', better: 'higher', note: 'Open-ended prompt recall without property-based testing from Table 1(b)' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV_ID);
    const tables = parseLtxTables(html);
    const t1s = tables.filter((t) => /^Table\s*1:/i.test(t.caption.trim()));
    if (t1s.length < 1) throw new Error('pbt-bench: Table 1 not found');
    const t4 = tables.find((t) => /^Table\s*4:/i.test(t.caption.trim()));

    const t4ByKey = new Map<string, { l1?: number; l2?: number; l3?: number }>();
    if (t4) {
      let curM = '';
      for (const r of t4.rows.slice(1)) {
        const c0 = (r[0] ?? '').trim();
        if (c0 && !/^Sole\s+non-monotone/i.test(c0)) curM = c0;
        const mode = (r[1] ?? '').trim().toLowerCase();
        if (!curM || mode !== 'pbt') continue;
        const l1 = firstNum(r[2]);
        const l2 = firstNum(r[3]);
        const l3 = firstNum(r[4]);
        t4ByKey.set(curM.toLowerCase(), { l1, l2, l3 });
      }
    }

    const baseByKey = new Map<string, number>();
    if (t1s[1]) {
      for (const r of t1s[1].rows.slice(2)) {
        const raw = (r[0] ?? '').trim();
        const rec = parseValPm(r[1]);
        if (raw && rec) baseByKey.set(raw.toLowerCase(), rec.val);
      }
    }

    const t2 = tables.find((t) => /^Table 2:/.test(t.caption) && t.rows[0]?.[1] === 'Runs');
    const t6 = tables.find((t) => /^Table 6:/.test(t.caption) && t.rows[0]?.[1] === 'Runs');
    const split = t2?.rows.findIndex((r) => r[0] === 'Problems with a test file in all runs of all conditions') ?? -1;
    if (!t2 || split < 1 || !t6) throw new Error('PBT-Bench run count tables changed');
    const fullFiles = new Map(t2.rows.slice(split + 1).map((r) => [r[0], r]));
    const postReview = new Map(t6.rows.slice(1).map((r) => [r[0], r]));
    const out: LeaderboardRow[] = [];

    // Table 1(a): PBT mode (leading leaderboard metric)
    let prevModel = '';
    for (const r of t1s[0].rows.slice(2)) {
      const raw = (r[0] ?? '').trim();
      if (!raw) continue;
      const rec = parseValPm(r[1]);
      if (!rec) continue;

      let model: string;
      let harness: string | undefined;
      let rawKey = raw.toLowerCase();
      if (/^\+\s*Claude\s+Code$/i.test(raw)) {
        if (!prevModel) continue;
        model = prevModel;
        harness = 'Claude Code';
        rawKey = '';
      } else {
        model = MODEL_MAP[rawKey] ?? raw;
        prevModel = model;
      }

      const metrics: Record<string, number> = {};
      const f1 = firstNum(r[2]);
      const perf = firstNum(r[3]);
      const turns = firstNum(r[4]);
      if (f1 !== undefined) metrics.fGe1 = f1;
      if (perf !== undefined) metrics.perfect = perf;
      if (turns !== undefined) metrics.turns = turns;
      const baseRec = rawKey ? baseByKey.get(rawKey) : undefined;
      if (baseRec !== undefined) metrics.baselineRecall = baseRec;
      const diff = rawKey ? t4ByKey.get(rawKey) : undefined;
      if (diff?.l1 !== undefined) metrics.l1 = diff.l1;
      if (diff?.l2 !== undefined) metrics.l2 = diff.l2;
      if (diff?.l3 !== undefined) metrics.l3 = diff.l3;

      // Appendix A.13 specifies three independent runs per original cell. Tables 1 and 6 give exceptions.
      const cell = harness ? 'Claude Code + Opus 4.8 (PBT prompt)' : raw === 'Opus 4.8' ? 'Opus 4.8 PBT' : undefined;
      let trials = 3;
      if (cell) {
        const row = postReview.get(cell);
        if (!row || !/^[1-9]\d*$/.test(row[1]) || parseValPm(row[5])?.val !== rec.val) throw new Error('PBT-Bench post-review recall mismatch');
        trials = Number(row[1]);
      }
      const subset = fullFiles.get(raw);
      if (subset) {
        if (!/^\d+$/.test(subset[2]) || !/^\d+\.\d+$/.test(subset[5]) || Number(subset[1].split('/')[2]) !== trials) throw new Error('PBT-Bench full PBT runs differ');
        metrics.allFilesProblems = Number(subset[2]);
        metrics.allFilesRecall = Number(subset[5]);
      }
      out.push({
        model,
        ...(harness ? { harness } : {}),
        score: rec.val,
        trials,
        ...(rec.hw !== undefined ? { low: round(rec.val - rec.hw, 2), high: round(rec.val + rec.hw, 2) } : {}),
        ...(Object.keys(metrics).length ? { metrics } : {}),
      });
    }

    return out;
  },
};

export default board;
