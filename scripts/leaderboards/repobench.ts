// RepoBench (arXiv:2306.03091, Table 3): repository-level code completion (RepoBench-C) unweighted
// mean Exact Match (%) across Python and Java, with per-language and context-category splits in parts.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperHtml, PAPER_TERMS } from '../lib/boards/arxiv-throttled.ts';
import { checked, grid, paperTables } from '../lib/boards/arxiv-span-tables.ts';
import { num } from '../lib/html.ts';

const FEED = 'https://arxiv.org/html/2306.03091';
const r2 = (v: number) => Math.round(v * 100) / 100;

const board: Leaderboard = {
  benchmark: 'repobench',
  static: 'paper',
  url: 'https://arxiv.org/abs/2306.03091',
  feed: FEED,
  terms: PAPER_TERMS,
  headline: 'Plain unweighted mean of Python and Java All Exact Match (%) on RepoBench-C, Table 3.',
  parts: {
    python: 'Python All EM',
    java: 'Java All EM',
    pythonXfF: 'Python XF-F EM',
    pythonXfR: 'Python XF-R EM',
    pythonIf: 'Python IF EM',
    javaXfF: 'Java XF-F EM',
    javaXfR: 'Java XF-R EM',
    javaIf: 'Java IF EM',
  },
  stats: {
    editSimilarity: { name: 'Mean Edit Similarity (Python and Java)', unit: '%', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await paperHtml(FEED);
    const tbl = paperTables(html)
      .map(grid)
      .find(
        (t) =>
          t.length >= 16 &&
          /Model/i.test(t[0]?.[1] ?? '') &&
          /Params/i.test(t[0]?.[2] ?? '') &&
          /XF-F/i.test(t[0]?.join(' ') ?? '') &&
          /All/i.test(t[0]?.join(' ') ?? ''),
      );
    if (!tbl) throw new Error('RepoBench Table 3 not found');

    type LangRec = { sizeB: number; em: number; es: number; xff: number; xfr: number; ifm: number };
    const byModel = new Map<string, { python?: LangRec; java?: LangRec }>();
    for (const r of tbl.slice(2)) {
      const lang = (r[0] ?? '').trim().toLowerCase();
      if (lang !== 'python' && lang !== 'java') continue;
      const base = (r[1] ?? '').trim();
      const params = (r[2] ?? '').trim();
      const xff = num(r[3]);
      const xfr = num(r[5]);
      const ifm = num(r[7]);
      const em = num(r[9]);
      const es = num(r[10]);
      if (!base || xff === undefined || xfr === undefined || ifm === undefined || em === undefined || es === undefined) continue;
      const model = `${base} ${params}`.trim();
      const rec = byModel.get(model) ?? {};
      const size = params.match(/^(\d+(?:\.\d+)?)([MB])$/);
      if (!size) throw new Error('RepoBench: unexpected Params. value ' + params);
      const sizeB = Number(size[1]) / (size[2] === 'M' ? 1000 : 1);
      rec[lang] = { sizeB, em, es, xff, xfr, ifm };
      byModel.set(model, rec);
    }

    const rows: LeaderboardRow[] = [];
    for (const [model, rec] of byModel) {
      if (!rec.python || !rec.java) continue;
      if (rec.python.sizeB !== rec.java.sizeB) throw new Error('RepoBench: language size mismatch for ' + model);
      rows.push({
        model,
        params: rec.python.sizeB,
        score: r2((rec.python.em + rec.java.em) / 2),
        metrics: {
          python: rec.python.em,
          java: rec.java.em,
          pythonXfF: rec.python.xff,
          pythonXfR: rec.python.xfr,
          pythonIf: rec.python.ifm,
          javaXfF: rec.java.xff,
          javaXfR: rec.java.xfr,
          javaIf: rec.java.ifm,
          editSimilarity: r2((rec.python.es + rec.java.es) / 2),
        },
      });
    }
    return checked(rows, 8);
  },
};

export default board;
