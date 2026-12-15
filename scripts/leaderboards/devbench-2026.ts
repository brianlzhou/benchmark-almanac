import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, parseLtxTables, firstNum, guardSnapshot, isRefRow, round } from '../lib/boards/np-ax7-tables.ts';

const ARXIV = '2601.11895';

const CAT_KEYS = ['apiUsage', 'codePurpose', 'code2nl', 'lowContext', 'patternMatching', 'syntax'] as const;
const LANG_KEYS = ['python', 'javascript', 'typescript', 'java', 'cpp', 'csharp'] as const;

export default {
  benchmark: 'devbench-2026',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from DevBench (arXiv:${ARXIV}, CC BY 4.0) HTML Tables 5 and 8.`,
  headline: 'DevBench (2026) overall functional Pass@1 (%) across 1,800 developer-telemetry code completion tasks from Tables 5 and 8, with six completion categories and six programming languages in parts.',
  parts: {
    apiUsage: { name: 'API Usage', group: 'Category' },
    codePurpose: { name: 'Code Purpose', group: 'Category' },
    code2nl: { name: 'Code2NL/NL2Code', group: 'Category' },
    lowContext: { name: 'Low Context', group: 'Category' },
    patternMatching: { name: 'Pattern Matching', group: 'Category' },
    syntax: { name: 'Syntax', group: 'Category' },
    python: { name: 'Python', group: 'Language' },
    javascript: { name: 'JavaScript', group: 'Language' },
    typescript: { name: 'TypeScript', group: 'Language' },
    java: { name: 'Java', group: 'Language' },
    cpp: { name: 'C++', group: 'Language' },
    csharp: { name: 'C#', group: 'Language' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const tables = parseLtxTables(html);
    const t5 = tables.find((x) => /Table 5\b/i.test(x.caption) && /Pass@1/i.test(x.caption));
    const t8 = tables.find((x) => /Table 8\b/i.test(x.caption) && /programming language/i.test(x.caption));
    if (!t5) throw new Error('devbench-2026: Table 5 not found');

    const langByModel = new Map<string, Record<string, number>>();
    if (t8) {
      for (const r of t8.rows.slice(1)) {
        const raw = (r[0] ?? '').trim();
        if (!raw || isRefRow(raw)) continue;
        const m: Record<string, number> = {};
        for (let i = 0; i < LANG_KEYS.length; i++) {
          const v = firstNum(r[1 + i]);
          if (v !== undefined) m[LANG_KEYS[i]] = round(v, 1);
        }
        langByModel.set(raw, m);
      }
    }

    const rows: LeaderboardRow[] = [];
    for (const r of t5.rows.slice(1)) {
      const raw = (r[0] ?? '').trim();
      if (!raw || isRefRow(raw)) continue;
      const overall = firstNum(r[1]);
      if (overall === undefined) continue;
      const metrics: Record<string, number> = {};
      for (let i = 0; i < CAT_KEYS.length; i++) {
        const v = firstNum(r[2 + i]);
        if (v !== undefined) metrics[CAT_KEYS[i]] = round(v, 1);
      }
      const lang = langByModel.get(raw);
      if (lang) Object.assign(metrics, lang);
      rows.push({
        model: guardSnapshot(raw),
        score: round(overall, 1),
        metrics,
      });
    }
    if (rows.length < 9) throw new Error(`devbench-2026: expected >=9 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
