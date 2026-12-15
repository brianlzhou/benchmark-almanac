import {
  cleanLtxCell,
  fetchArxivHtml,
  firstNum,
  guardSnapshot,
  parseLtxTables,
  round,
} from '../lib/boards/pb2-ax11-tables.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const ARXIV = '2509.22908';

type LangKey = 'dafny' | 'verus' | 'lean';

function mapModel(raw: string): string {
  const s = cleanLtxCell(raw);
  if (s === 'claude-opus-4.1') return 'Claude Opus 4.1';
  if (s === 'gpt-5-mini') return 'GPT-5-mini';
  if (s === 'gpt-5') return 'GPT-5';
  if (s === 'claude-sonnet-4') return 'Claude Sonnet 4';
  if (s === 'gemini-2.5-pro') return guardSnapshot('gemini-2.5-pro');
  if (s === 'gemini-2.5-flash') return guardSnapshot('gemini-2.5-flash');
  if (s === 'grok-code') return 'grok-code-fast-1';
  if (s === 'glm-4.5') return 'GLM-4.5';
  if (s === 'deepseek-chat-v3.1') return 'DeepSeek-V3.1';
  return s;
}

export default {
  benchmark: 'vericoding-benchmark',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from Vericoding Benchmark (arXiv:${ARXIV}, Table 3), distributed under the arXiv.org perpetual non-exclusive license.`,
  parts: {
    dafnyCoGen: { name: 'Dafny Verified CoGen', group: 'Dafny Sources', unit: '%', better: 'higher' },
    verusCoGen: { name: 'Verus Verified CoGen', group: 'Verus Sources', unit: '%', better: 'higher' },
    leanCoGen: { name: 'Lean Verified CoGen', group: 'Lean Sources', unit: '%', better: 'higher' },
    dafny: { name: 'Dafny Total', group: 'Language Totals', unit: '%', better: 'higher' },
    verus: { name: 'Verus Total', group: 'Language Totals', unit: '%', better: 'higher' },
    lean: { name: 'Lean Total', group: 'Language Totals', unit: '%', better: 'higher' },
    dafnyApps: { name: 'Dafny APPStest', group: 'Dafny Sources', unit: '%', better: 'higher' },
    dafnyHumanEval: { name: 'Dafny HumanEval', group: 'Dafny Sources', unit: '%', better: 'higher' },
    dafnyBench: { name: 'Dafny DafnyBench', group: 'Dafny Sources', unit: '%', better: 'higher' },
    verusApps: { name: 'Verus APPStest', group: 'Verus Sources', unit: '%', better: 'higher' },
    verusHumanEval: { name: 'Verus HumanEval', group: 'Verus Sources', unit: '%', better: 'higher' },
    verusBench: { name: 'Verus DafnyBench', group: 'Verus Sources', unit: '%', better: 'higher' },
    leanApps: { name: 'Lean APPStest', group: 'Lean Sources', unit: '%', better: 'higher' },
    leanHumanEval: { name: 'Lean HumanEval', group: 'Lean Sources', unit: '%', better: 'higher' },
    leanBench: { name: 'Lean DafnyBench', group: 'Lean Sources', unit: '%', better: 'higher' },
  },
  headline:
    'Plain macro mean of verified program synthesis success rates (%) across the three formal language totals (Dafny, Verus, and Lean) from Table 3 of Vericoding Benchmark (arXiv:2509.22908), with per-language totals and key dataset breakdowns in parts. Higher is better. Model union rows are excluded, and undated gemini-2.5-pro and gemini-2.5-flash are guarded.',
  aliases: {
    'Claude Opus 4.1': 'claude-opus-4-1',
    'GPT-5-mini': 'gpt-5-mini',
    'GPT-5': 'gpt-5',
    'Claude Sonnet 4': 'claude-sonnet-4',
    'grok-code-fast-1': 'grok-code-fast-1',
    'GLM-4.5': 'glm-4-5',
    'DeepSeek-V3.1': 'deepseek-v3-1',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const tables = parseLtxTables(html);
    const t = tables.find(
      (tbl) => /Table 3\b/i.test(tbl.caption) && /Vericoding results/i.test(tbl.caption),
    );
    if (!t) throw new Error('vericoding-benchmark: Table 3 not found');

    if (t.rows[0]?.[7] !== 'VerifCogen') throw new Error('Missing Verified CoGen column');
    const byModel = new Map<string, Partial<Record<LangKey, { total: number; apps: number; he: number; db: number; coGen: number }>>>();
    let lang: LangKey | null = null;
    for (const r of t.rows.slice(1)) {
      if (r.length < 10) continue;
      const c0 = cleanLtxCell(r[0]);
      if (['Dafny', 'Verus', 'Lean'].includes(c0) && r[7] !== '172 tasks') throw new Error('Unexpected Verified CoGen split');
      if (c0 === 'Dafny') {
        lang = 'dafny';
        continue;
      }
      if (c0 === 'Verus') {
        lang = 'verus';
        continue;
      }
      if (c0 === 'Lean') {
        lang = 'lean';
        continue;
      }
      if (!lang || !c0 || /^model union$/i.test(c0)) continue;
      const db = firstNum(r[3]);
      const he = firstNum(r[4]);
      const apps = firstNum(r[8]);
      const total = firstNum(r[9]);
      if (db === undefined || he === undefined || apps === undefined || total === undefined) continue;
      const entry = byModel.get(c0) ?? {};
      const coGen = r[7].match(/^(\d+(?:\.\d+)?)%$/);
      if (!coGen || entry[lang]) throw new Error('Invalid Verified CoGen result');
      entry[lang] = { total, apps, he, db, coGen: Number(coGen[1]) };
      byModel.set(c0, entry);
    }

    const rows: LeaderboardRow[] = [];
    for (const [rawModel, data] of byModel.entries()) {
      if (!data.dafny || !data.verus || !data.lean) continue;
      const score = round((data.dafny.total + data.verus.total + data.lean.total) / 3, 2);
      rows.push({
        model: mapModel(rawModel),
        score,
        metrics: {
          dafnyCoGen: data.dafny.coGen,
          verusCoGen: data.verus.coGen,
          leanCoGen: data.lean.coGen,
          dafny: data.dafny.total,
          verus: data.verus.total,
          lean: data.lean.total,
          dafnyApps: data.dafny.apps,
          dafnyHumanEval: data.dafny.he,
          dafnyBench: data.dafny.db,
          verusApps: data.verus.apps,
          verusHumanEval: data.verus.he,
          verusBench: data.verus.db,
          leanApps: data.lean.apps,
          leanHumanEval: data.lean.he,
          leanBench: data.lean.db,
        },
      });
    }
    if (rows.length !== 9) throw new Error(`vericoding-benchmark: expected 9 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
