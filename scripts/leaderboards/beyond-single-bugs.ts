import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, parseLtxTables, firstNum, guardSnapshot, round } from '../lib/boards/np-ax7-tables.ts';

const ARXIV = '2512.22306';

const MODEL_MAP: Record<string, string> = {
  'qwen2.5-32b': 'Qwen2.5-32B-Instruct',
  'qwen2.5-72b': 'Qwen2.5-72B-Instruct',
  'llama-3.3-70b': 'Llama-3.3-70B-Instruct',
  'mistral-3.2-24b': 'Mistral Small 3.2',
  'gpt-4o-mini': 'GPT-4o-mini',
};

const LANGS = [
  { key: 'c', re: /Table 1\b.*for C\b/i },
  { key: 'cpp', re: /Table 2\b.*for C\+\+/i },
  { key: 'js', re: /Table 3\b.*for JavaScript/i },
  { key: 'python', re: /Table 4\b.*for Python/i },
] as const;

export default {
  benchmark: 'beyond-single-bugs',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from Beyond Single Bugs (arXiv:${ARXIV}) HTML Tables 1 to 4, arXiv.org perpetual non-exclusive license.`,
  headline: 'Beyond Single Bugs equal-weighted mean multi-vulnerability F1 score across C, C++, JavaScript, and Python at 1, 3, 5, and 9 vulnerabilities per file from Tables 1 to 4.',
  parts: {
    c: { name: 'C', group: 'Language' },
    cpp: { name: 'C++', group: 'Language' },
    js: { name: 'JavaScript', group: 'Language' },
    python: { name: 'Python', group: 'Language' },
    v1: { name: '1 Vulnerability', group: 'Density' },
    v3: { name: '3 Vulnerabilities', group: 'Density' },
    v5: { name: '5 Vulnerabilities', group: 'Density' },
    v9: { name: '9 Vulnerabilities', group: 'Density' },
  },
  stats: {
    precision: { name: 'Mean Precision', unit: 'score', better: 'higher' },
    recall: { name: 'Mean Recall', unit: 'score', better: 'higher' },
    mae: { name: 'Mean Count MAE', unit: 'score', better: 'lower' },
    exactFile: { name: 'Mean Exact File Match', unit: '%', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const tables = parseLtxTables(html);

    interface Acc {
      raw: string;
      byLang: Record<string, number[]>;
      byDens: Record<string, number[]>;
      f1: number[];
      p: number[];
      r: number[];
      mae: number[];
      ef: number[];
    }
    const accs = new Map<string, Acc>();

    for (const { key, re } of LANGS) {
      const t = tables.find((x) => re.test(x.caption));
      if (!t) throw new Error(`beyond-single-bugs: missing table for ${key}`);
      let curModel = '';
      for (const row of t.rows.slice(1)) {
        const m = (row[0] ?? '').trim();
        if (m) curModel = m;
        if (!curModel) continue;
        const dens = (row[1] ?? '').trim();
        const p = firstNum(row[2]), rec = firstNum(row[3]), f1 = firstNum(row[4]), mae = firstNum(row[5]), ef = firstNum(row[6]);
        if (f1 === undefined || !['1', '3', '5', '9'].includes(dens)) continue;
        const lk = curModel.toLowerCase();
        let a = accs.get(lk);
        if (!a) {
          a = { raw: curModel, byLang: {}, byDens: {}, f1: [], p: [], r: [], mae: [], ef: [] };
          accs.set(lk, a);
        }
        (a.byLang[key] ??= []).push(f1);
        (a.byDens[`v${dens}`] ??= []).push(f1);
        a.f1.push(f1);
        if (p !== undefined) a.p.push(p);
        if (rec !== undefined) a.r.push(rec);
        if (mae !== undefined) a.mae.push(mae);
        if (ef !== undefined) a.ef.push(ef);
      }
    }

    const avg = (xs: number[]) => round(xs.reduce((s, x) => s + x, 0) / xs.length, 4);
    const rows: LeaderboardRow[] = [];
    for (const [lk, a] of accs) {
      if (a.f1.length !== 16) throw new Error(`beyond-single-bugs: expected 16 cells for ${a.raw}, got ${a.f1.length}`);
      const metrics: Record<string, number> = {
        c: avg(a.byLang.c),
        cpp: avg(a.byLang.cpp),
        js: avg(a.byLang.js),
        python: avg(a.byLang.python),
        v1: avg(a.byDens.v1),
        v3: avg(a.byDens.v3),
        v5: avg(a.byDens.v5),
        v9: avg(a.byDens.v9),
        precision: avg(a.p),
        recall: avg(a.r),
        mae: avg(a.mae),
        exactFile: round(a.ef.reduce((s, x) => s + x, 0) / a.ef.length, 2),
      };
      rows.push({
        model: guardSnapshot(MODEL_MAP[lk] ?? a.raw),
        score: avg(a.f1),
        metrics,
      });
    }
    if (rows.length < 5) throw new Error(`beyond-single-bugs: expected >=5 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
