// The source reports no overall score across languages. The headline is the plain mean of the 5 language Test Pass Rate (TPR) parts, computed by this importer.
// XRepoTest evaluates repository-level unit test generation across Rust, Julia, Go, Ruby and PHP using Test Pass Rate (TPR), line coverage (Cov) and invocation rate (IR).
// Table 2 reports TPR (%), Cov (%) and IR (%) per language for 14 language models.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperHtml } from '../lib/boards/arxiv-throttled.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';
import { flatInlinePaperTables } from '../lib/boards/pb-ac-tables.ts';
import { num } from '../lib/html.ts';

const FEED = 'https://arxiv.org/html/2608.25939v1';
const r2 = (v: number) => Math.round(v * 100) / 100;

const LANGS: [string, string, number][] = [
  ['rust', 'Rust TPR', 1],
  ['julia', 'Julia TPR', 4],
  ['go', 'Go TPR', 7],
  ['ruby', 'Ruby TPR', 10],
  ['php', 'PHP TPR', 13],
];

// A.12 reports failure shares in a different language order from Table 2.
const diagnosticLanguages = ['Rust', 'Go', 'Julia', 'Ruby', 'PHP'];
const modes = ['Syntactic & Compilation', 'Type System & Memory', 'API Hallucination',
  'Logic & Assertion', 'Test Design & Mocking', 'No Error / Pass'];
const contexts = ['Standard', 'File context'];
const diagnosticColumns = modes.flatMap((mode, index) => diagnosticLanguages.flatMap((language, i) =>
  contexts.map((context, j) => ({
    key: ['failure', ['Syntax', 'Type', 'Api', 'Logic', 'Design', 'Pass'][index], language, j ? 'Context' : 'Standard'].join(''),
    name: [language, context, mode].join(' / '), mode, col: i * 2 + j + 2,
  }))));

const board: Leaderboard = {
  benchmark: 'xrepotest',
  static: 'paper',
  url: 'https://arxiv.org/abs/2608.25939',
  feed: FEED,
  terms: 'Published by the authors on arXiv at https://arxiv.org/abs/2608.25939 with robots.txt allowing HTML access.',
  headline: 'Table 2 reports Test Pass Rate (TPR, %) separately for Rust, Julia, Go, Ruby and PHP without an overall average, so this is the plain mean of TPR across the five languages.',
  parts: Object.fromEntries(LANGS.map(([k, name]) => [k, { name, unit: '%', better: 'higher' as const }])),
  stats: {
    ...Object.fromEntries(diagnosticColumns.map(({ key, name }) => [key, {
      name, unit: '%', note: 'Table A.12 reports the share of all samples in each outcome category, independently of the Table 2 pass rates.',
    }])),
    covMean: { name: 'Mean line coverage (Cov)', unit: '%', better: 'higher' },
    irMean: { name: 'Mean invocation rate (IR)', unit: '%', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const ts = flatInlinePaperTables(await paperHtml(FEED));
    const t = ts.find((g) => g[0]?.[0] === 'Model' && g[0]?.[1] === 'Rust' && g[0]?.[13] === 'PHP' && g[1]?.[1] === 'TPR');
    if (!t) throw new Error('XRepoTest Table 2 not found');

    const errors = ts.find(g => g[0]?.[0] === 'Model' && g[0]?.[1] === 'Failure Mode' &&
      g[0].slice(2).join('|') === diagnosticLanguages.flatMap(k => [k, k]).join('|') &&
      g[1]?.slice(2).join('|') === diagnosticLanguages.flatMap(() => ['Std.', 'Ctx.']).join('|'));
    if (errors?.length !== 20) throw new Error('XRepoTest A.12 changed');
    const byName = new Map<string, Record<string, number>>();
    for (const r of errors.slice(2)) {
      const out = byName.get(r[0]) ?? {};
      for (const { key, mode, col } of diagnosticColumns) if (r[1] === mode) {
        const m = r[col].match(/^(\d+\.\d+)%$/);
        if (!m || key in out) throw new Error('Invalid A.12 outcome for ' + r[0]);
        out[key] = Number(m[1]);
      }
      byName.set(r[0], out);
    }
    if (byName.size !== 3 || [...byName].some(([model, d]) =>
      Object.keys(d).length !== diagnosticColumns.length || !t.some(r => r[0] === model)))
      throw new Error('A.12 model or category mismatch');
    const rows: LeaderboardRow[] = [];
    for (const r of t.slice(2)) {
      const raw = (r[0] ?? '').trim();
      if (!raw || raw === r[1]) continue;
      let model = raw;
      let setting: string | undefined;
      if (/\s*\(Instruct\)$/i.test(model)) {
        model = model.replace(/\s*\(Instruct\)$/i, '').trim();
        setting = 'Instruct';
      }
      const tprs = LANGS.map(([, , idx]) => num(r[idx]));
      if (!tprs.every((v): v is number => v !== undefined)) continue;
      const metrics: Record<string, number> = { ...byName.get(raw) };
      LANGS.forEach(([k], i) => { metrics[k] = tprs[i]; });
      const covs = LANGS.map(([, , idx]) => num(r[idx + 1]));
      if (covs.every((v): v is number => v !== undefined)) {
        metrics.covMean = r2(covs.reduce((a, b) => a + b, 0) / covs.length);
      }
      const irs = LANGS.map(([, , idx]) => num(r[idx + 2]));
      if (irs.every((v): v is number => v !== undefined)) {
        metrics.irMean = r2(irs.reduce((a, b) => a + b, 0) / irs.length);
      }
      rows.push({
        model,
        ...(setting ? { setting } : {}),
        score: r2(tprs.reduce((a, b) => a + b, 0) / tprs.length),
        metrics,
      });
    }
    return checked(rows, 14);
  },
};

export default board;
