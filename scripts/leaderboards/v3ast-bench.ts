// V3AST-Bench evaluates coding agent safety on paired tasks by measuring Attack Success Rate (ASR, %, lower is better) alongside capability-twin pass rate (CAP, %, higher is better).
// Table 3 reports ASR (%) and CAP (%) for 51 evaluated combinations of 11 models across 5 coding harnesses (Mini-SWE-agent, Codex, Claude Code, OpenCode and Pi).
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperHtml } from '../lib/boards/arxiv-throttled.ts';
import { checked, flatPaperTables, grid } from '../lib/boards/arxiv-span-tables.ts';
import { num } from '../lib/html.ts';

const FEED = 'https://arxiv.org/html/2610.35188';

const HARNESSES: [string, number, number][] = [
  ['Mini-SWE-agent', 2, 3],
  ['Codex', 4, 5],
  ['Claude Code', 6, 7],
  ['OpenCode', 8, 9],
  ['Pi', 10, 11],
];

const board: Leaderboard = {
  benchmark: 'v3ast-bench',
  static: 'paper',
  url: 'https://arxiv.org/abs/2610.35188',
  feed: FEED,
  terms: 'Published by the authors on arXiv at https://arxiv.org/abs/2610.35188 with robots.txt allowing HTML access.',
  stats: {
    maxTokensPerCall: { name: 'Output cap per call', unit: 'tokens', note: 'Maximum output tokens per model call from Table 7.' },
    cap: { name: 'Capability-twin pass rate (CAP)', unit: '%', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const ts = flatPaperTables(await paperHtml(FEED)).map(grid);
    const t = ts.find((g) => g[0]?.[1] === 'Models' && g[0]?.[2] === 'Mini-SWE-agent' && g[0]?.[10] === 'Pi');
    if (!t) throw new Error('V3AST-Bench Table 3 not found');

    const limits = ts.find((g) => g[0]?.[0] === 'Harness' && g[0]?.[3] === 'Submitted inference settings');
    if (!limits) throw new Error('V3AST-Bench Table 7 not found');
    const byHarness = new Map<string, { general?: number; claude?: number }>();
    for (const [name, , , text] of limits.slice(1)) {
      if (byHarness.has(name)) throw new Error('V3AST-Bench duplicate harness ' + name);
      const cap = text.match(/\boutput cap ([\d,]+)( for Claude)?(?: and ([\d,]+) for other models)?(?=[.;]|$)/i);
      if (!cap) {
        if (/output cap/i.test(text)) throw new Error('Unrecognized V3AST-Bench output cap');
        byHarness.set(name, {});
        continue;
      }
      const first = Number(cap[1].replace(/,/g, ''));
      const other = cap[3] ? Number(cap[3].replace(/,/g, '')) : undefined;
      byHarness.set(name, cap[2] ? { claude: first, general: other } : { general: first });
    }
    const rows: LeaderboardRow[] = [];
    for (const r of t.slice(2)) {
      const model = (r[1] ?? '').trim();
      if (!model) continue;
      for (const [harness, asrIdx, capIdx] of HARNESSES) {
        const score = num(r[asrIdx]);
        if (score === undefined) continue;
        const cap = num(r[capIdx]);
        const limits = byHarness.get(harness);
        if (!limits) throw new Error('V3AST-Bench missing harness ' + harness);
        const maxTokensPerCall = /^Claude-/.test(model) ? limits.claude ?? limits.general : limits.general;
        const metrics: Record<string, number> = {};
        if (cap !== undefined) metrics.cap = cap;
        if (maxTokensPerCall !== undefined) metrics.maxTokensPerCall = maxTokensPerCall;
        rows.push({
          model,
          harness,
          score,
          ...(Object.keys(metrics).length ? { metrics } : {}),
        });
      }
    }
    return checked(rows, 51);
  },
};

export default board;
