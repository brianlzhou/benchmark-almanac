import type { Leaderboard, LeaderboardRow } from './types.ts';
import {
  fetchArxivHtml,
  parseLtxTables,
  firstNum,
  guardSnapshot,
  isRefRow,
} from '../lib/boards/pb2-ax11-tables.ts';

const ARXIV = '2510.08720';

// Section 3.1.1 explicitly names Claude-Sonnet-4 and Claude-Sonnet-4-Thinking.
// DeepSeek-V3, GPT-4o, Qwen3-235B-A22B, and Qwen-Coder-Plus lack snapshot/version dates.
const MODEL_MAP: Record<string, { model: string; thinking?: boolean }> = {
  'Deepseek-V3': { model: 'DeepSeek-V3' },
  'Qwen3-235B-A22B': { model: 'Qwen3-235B-A22B (version unspecified)' },
  'Qwen-Coder-Plus': { model: 'Qwen-Coder-Plus (snapshot unspecified)' },
  Claude4: { model: 'Claude Sonnet 4' },
  'Claude4-Thinking': { model: 'Claude Sonnet 4', thinking: true },
};

const METHOD_NORM: Record<string, string> = {
  CRUX: 'CRUX',
  Crux: 'CRUX',
  PSEUDO: 'PSEUDO',
  ALGO: 'ALGO',
  LCB: 'LCB',
  HT: 'HT',
};

export default {
  benchmark: 'tc-bench-code',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from TC-Bench (arXiv:${ARXIV}, arXiv.org perpetual non-exclusive license) HTML Tables 1 and 2.`,
  headline:
    'Fault-detection coverage measured by HackRate (HR, % of wrong code submissions excluded by generated test cases) across five test-case generation methods in Tables 1 and 2, with PassRate and verdict breakdowns in stats.',
  stats: {
    passRate: { name: 'PassRate (PR)', unit: '%', better: 'higher' },
    nonExcludedRate: { name: 'Accepted Wrong Code Rate (AC)', unit: '%', better: 'lower' },
    waRate: { name: 'Wrong Answer Exclusion Rate (WA)', unit: '%', better: 'higher' },
    reRate: { name: 'Runtime Error Exclusion Rate (RE)', unit: '%', better: 'higher' },
    tleRate: { name: 'Time Limit Exceeded Exclusion Rate (TLE)', unit: '%', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const tables = parseLtxTables(html);
    const t1 = tables.find(
      (x) => /Table\s*1\b/i.test(x.caption) && /all evaluated model-method combinations/i.test(x.caption),
    );
    const t2 = tables.find(
      (x) => /Table\s*2\b/i.test(x.caption) && /Model Performance Comparison/i.test(x.caption),
    );
    if (!t1 || !t2) throw new Error('tc-bench-code: Tables 1 and 2 not found');

    const rows: LeaderboardRow[] = [];
    for (const tbl of [t1, t2]) {
      let open: boolean | undefined;
      for (const r of tbl.rows.slice(1)) {
        const groupLabel = r[0]?.trim();
        if (groupLabel === 'Open Source') { open = true; continue; }
        if (groupLabel === 'Closed Source') { open = false; continue; }
        const rawModel = (r[0] ?? '').trim();
        const rawMethod = (r[1] ?? '').trim();
        if (!rawModel || !rawMethod || isRefRow(rawModel)) continue;
        if (/^(Open Source|Closed Source)/i.test(rawModel)) continue;
        const method = METHOD_NORM[rawMethod];
        if (!method) continue;

        const pr = firstNum(r[2]);
        const ac = firstNum(r[3]);
        const wa = firstNum(r[4]);
        const re = firstNum(r[5]);
        const tle = firstNum(r[6]);
        const hr = firstNum(r[7]);
        if (hr === undefined) continue;

        const metrics: Record<string, number> = {};
        if (pr !== undefined) metrics.passRate = pr;
        if (ac !== undefined) metrics.nonExcludedRate = ac;
        if (wa !== undefined) metrics.waRate = wa;
        if (re !== undefined) metrics.reRate = re;
        if (tle !== undefined) metrics.tleRate = tle;

        const mapped = MODEL_MAP[rawModel];
        const model = guardSnapshot(mapped?.model ?? rawModel);
        const setting = mapped?.thinking ? `${method} (thinking)` : method;

        rows.push({
          model,
          ...(open !== undefined ? { open } : {}),
          setting,
          score: hr,
          metrics,
        });
      }
    }

    if (rows.length < 60) throw new Error(`tc-bench-code: expected 60 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
