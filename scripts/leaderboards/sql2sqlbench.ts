import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperHtml, PAPER_TERMS } from '../lib/boards/arxiv-throttled.ts';
import { checked, flatPaperTables, grid } from '../lib/boards/arxiv-span-tables.ts';

const feed = 'https://arxiv.org/html/2612.00785';

// Section 5 expands the shortened Qwen labels and notes CrackSQL is powered by DeepSeek-R1.
const SYSTEMS: Record<string, { model: string; harness?: string }> = {
  SQLGlot: { model: 'SQLGlot' },
  'DeepSeek-V3': { model: 'DeepSeek-V3' },
  'DeepSeek-R1': { model: 'DeepSeek-R1' },
  'Claude Sonnet 4.6': { model: 'Claude Sonnet 4.6' },
  'GPT-4o': { model: 'GPT-4o' },
  'Qwen3-30B': { model: 'Qwen3-30B-A3B' },
  'Qwen3-Coder-30B': { model: 'Qwen3-Coder-30B-A3B-Instruct' },
  CrackSQL: { model: 'DeepSeek-R1', harness: 'CrackSQL' },
};

const INCOMPLETE = new Set(['Ora2Pg', 'SQLines', 'Mallet']);

function check(ok: unknown, msg = 'SQL2SQLBench paper changed'): asserts ok {
  if (!ok) throw new Error(msg);
}

function pct(s: string): number {
  const t = s.trim();
  check(/^\d+(?:\.\d+)?$/.test(t) && Number(t) <= 100, `SQL2SQLBench unexpected percent: ${s}`);
  return Number(t);
}

const board: Leaderboard = {
  benchmark: 'sql2sqlbench',
  static: 'paper',
  url: `${feed}#S5.T5`,
  feed,
  terms: PAPER_TERMS,
  harnesses: 'system',
  notModels: /^SQLGlot$/,
  headline: 'Plain mean of translation accuracy across all six source-dialect groups in Table 5 (MySQL, PostgreSQL, Oracle, SQLite, SQL Server, and Snowflake), as the paper reports per-dialect columns without one combined average. Systems missing one or more dialects (Ora2Pg, SQLines, and Mallet) are excluded.',
  parts: {
    mysql: { name: 'MySQL to others', unit: '%', group: 'Source dialect' },
    postgresql: { name: 'PostgreSQL to others', unit: '%', group: 'Source dialect' },
    oracle: { name: 'Oracle to others', unit: '%', group: 'Source dialect' },
    sqlite: { name: 'SQLite to others', unit: '%', group: 'Source dialect' },
    sqlserver: { name: 'SQL Server to others', unit: '%', group: 'Source dialect' },
    snowflake: { name: 'Snowflake to others', unit: '%', group: 'Source dialect' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await paperHtml(feed);
    check(html.includes('SQL2SQLBench') && html.includes('Qwen3-Coder-30B-A3B-Instruct') && html.includes('Qwen3-30B-A3B'));
    const fig = /<figure\b[^>]*\bid="S5\.T5"[^>]*>([\s\S]*?)<\/figure>/i.exec(html);
    check(fig, 'SQL2SQLBench Table 5 missing');
    const g = grid(flatPaperTables(fig[1])[0]);
    check(g.length === 12 && g[0].length === 8, `SQL2SQLBench Table 5 shape ${g.length}x${g[0]?.length}`);
    check(g[0][0] === 'Paradigm' && g[0][1] === 'Translator' && g[0][2].startsWith('MySQL') && g[0][7].startsWith('Snowflake'));

    const rows: LeaderboardRow[] = [];
    for (let i = 1; i < g.length; i++) {
      const r = g[i];
      const raw = r[1].replace(/\s*\([^)]*\)\s*/g, '').trim();
      const vals = r.slice(2).map((c) => c.trim());
      if (INCOMPLETE.has(raw)) {
        check(vals.some((v) => v === '–' || v === '-'), `SQL2SQLBench expected missing dialect for ${raw}`);
        continue;
      }
      const spec = SYSTEMS[raw];
      check(spec, `SQL2SQLBench unexpected translator: ${raw}`);
      const [mysql, postgresql, oracle, sqlite, sqlserver, snowflake] = vals.map(pct);
      const score = Number(((mysql + postgresql + oracle + sqlite + sqlserver + snowflake) / 6).toFixed(2));
      rows.push({
        model: spec.model,
        ...(spec.harness ? { harness: spec.harness } : {}),
        score,
        metrics: { mysql, postgresql, oracle, sqlite, sqlserver, snowflake },
      });
    }
    check(rows.length === 8, `SQL2SQLBench expected 8 complete rows, got ${rows.length}`);
    return checked(rows, 8);
  },
};

export default board;
