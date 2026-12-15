import {
  cleanLtxCell,
  fetchArxivHtml,
  firstNum,
  parseLtxTables,
  round,
} from '../lib/boards/pb2-ax11-tables.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const ARXIV = '2509.18808';

function srNum(raw: string | undefined): number | undefined {
  if (!raw) return undefined;
  return firstNum(raw.replace(/\s+\./g, '.'));
}

interface ModelSpec {
  model: string;
  setting?: string;
}

const ABBR_MAP: Record<string, ModelSpec> = {
  'OSS-120-T': { model: 'gpt-oss-120b', setting: 'medium' },
  'DS-T': { model: 'DeepSeek-V3.1', setting: 'thinking' },
  'QW3-235-T': { model: 'Qwen3-235B-A22B-Thinking-2507' },
  'G5-M': { model: 'GPT-5-mini' },
  'QW3-Coder': { model: 'Qwen3-Coder-480B-A35B-Instruct' },
  'QW3-235': { model: 'Qwen3-235B-A22B-Instruct-2507' },
  'DS': { model: 'DeepSeek-V3.1', setting: 'non-thinking' },
  'QW3-30-T': { model: 'Qwen3-30B-A3B-Think (snapshot unspecified)' },
  'OSS-20-T': { model: 'gpt-oss-20b', setting: 'medium' },
  'QW3-30': { model: 'Qwen3-30B-A3B (snapshot unspecified)' },
  'OSS-20': { model: 'gpt-oss-20b', setting: 'low' },
};

function parseSplit(rows: string[][]): Map<string, { pyAcc: number; pyCr: number; javaAcc: number; javaCr: number }> {
  const out = new Map<string, { pyAcc?: number; pyCr?: number; javaAcc?: number; javaCr?: number }>();
  let lang: 'py' | 'java' | '' = '';
  for (const r of rows.slice(2)) {
    const key = cleanLtxCell(r[0]);
    if (!key) continue;
    if (/^Python$/i.test(key)) { lang = 'py'; continue; }
    if (/^Java$/i.test(key)) { lang = 'java'; continue; }
    if (!lang || r.length < 15) continue;
    const bsAcc = srNum(r[11]);
    const bsCr = srNum(r[13]);
    if (bsAcc === undefined || bsCr === undefined) continue;
    const rec = out.get(key) ?? {};
    if (lang === 'py') {
      rec.pyAcc = round(bsAcc * 100, 2);
      rec.pyCr = round(bsCr * 100, 2);
    } else {
      rec.javaAcc = round(bsAcc * 100, 2);
      rec.javaCr = round(bsCr * 100, 2);
    }
    out.set(key, rec);
  }
  const complete = new Map<string, { pyAcc: number; pyCr: number; javaAcc: number; javaCr: number }>();
  for (const [k, v] of out) {
    if (v.pyAcc !== undefined && v.pyCr !== undefined && v.javaAcc !== undefined && v.javaCr !== undefined) {
      complete.set(k, { pyAcc: v.pyAcc, pyCr: v.pyCr, javaAcc: v.javaAcc, javaCr: v.javaCr });
    }
  }
  return complete;
}

export default {
  benchmark: 'sr-eval',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from SR-Eval (arXiv:${ARXIV}, Tables 3 and 4), arXiv.org perpetual non-exclusive license.`,
  parts: {
    funcPython: { name: 'Function-level Python', group: 'Task Splits', unit: '%', better: 'higher' },
    funcJava: { name: 'Function-level Java', group: 'Task Splits', unit: '%', better: 'higher' },
    repoPython: { name: 'Repo-level Python', group: 'Task Splits', unit: '%', better: 'higher' },
    repoJava: { name: 'Repo-level Java', group: 'Task Splits', unit: '%', better: 'higher' },
  },
  stats: {
    crFuncPython: { name: 'Function-level Python Complete Rate', unit: '%', better: 'higher' },
    crFuncJava: { name: 'Function-level Java Complete Rate', unit: '%', better: 'higher' },
    crRepoPython: { name: 'Repo-level Python Complete Rate', unit: '%', better: 'higher' },
    crRepoJava: { name: 'Repo-level Java Complete Rate', unit: '%', better: 'higher' },
  },
  headline:
    'Macro average of Basic Context (BS) multi-round accuracy (%) across function-level Python, function-level Java, repository-level Python, and repository-level Java from Tables 3 and 4 of SR-Eval (arXiv:2509.18808), excluding oracle Golden Context (GS). Per-split accuracies are in parts and Complete Task Rates (CR) in stats. Undated Qwen3-30B-A3B variants without a 2507 tag are guarded.',
  aliases: {
    'gpt-oss-120b': 'gpt-oss-120b',
    'gpt-oss-20b': 'gpt-oss-20b',
    'DeepSeek-V3.1': 'deepseek-v3-1',
    'Qwen3-235B-A22B-Thinking-2507': 'qwen3-235b-a22b-thinking-jul-2025',
    'Qwen3-235B-A22B-Instruct-2507': 'qwen3-235b-a22b-instruct-jul-2025',
    'Qwen3-Coder-480B-A35B-Instruct': 'qwen3-coder-480b-a35b',
    'GPT-5-mini': 'gpt-5-mini',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const tables = parseLtxTables(html);
    const tFunc = tables.find(
      (tbl) => /Table 3\b/i.test(tbl.caption) && /function-level/i.test(tbl.caption),
    );
    const tRepo = tables.find(
      (tbl) => /Table 4\b/i.test(tbl.caption) && /repository-level/i.test(tbl.caption),
    );
    if (!tFunc || !tRepo) throw new Error('sr-eval: Table 3 or Table 4 not found');

    const funcMap = parseSplit(tFunc.rows);
    const repoMap = parseSplit(tRepo.rows);

    const rows: LeaderboardRow[] = [];
    for (const [abbr, f] of funcMap) {
      const rp = repoMap.get(abbr);
      const spec = ABBR_MAP[abbr];
      if (!rp || !spec) continue;
      rows.push({
        model: spec.model,
        ...(spec.setting ? { setting: spec.setting } : {}),
        score: round((f.pyAcc + f.javaAcc + rp.pyAcc + rp.javaAcc) / 4, 2),
        metrics: {
          funcPython: f.pyAcc,
          funcJava: f.javaAcc,
          repoPython: rp.pyAcc,
          repoJava: rp.javaAcc,
          crFuncPython: f.pyCr,
          crFuncJava: f.javaCr,
          crRepoPython: rp.pyCr,
          crRepoJava: rp.javaCr,
        },
      });
    }
    if (rows.length !== 11) throw new Error(`sr-eval: expected 11 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
