import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, parseLtxTables, firstNum, guardSnapshot, isRefRow, round } from '../lib/boards/np-ax7-tables.ts';

const ARXIV = '2512.06915';

const LANG_COLS: [number, string, string][] = [
  [1, 'python', 'Python'],
  [2, 'javascript', 'JavaScript'],
  [3, 'java', 'Java'],
  [4, 'cpp', 'C++'],
  [5, 'c', 'C'],
  [6, 'go', 'Go'],
  [7, 'ruby', 'Ruby'],
  [8, 'rust', 'Rust'],
  [9, 'php', 'PHP'],
];

export default {
  benchmark: 'multi-docker-eval',
  static: 'paper',
  harnesses: 'system',
  reference: ['SWE-Builder', 'RepoLaunch'],
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from Multi-Docker-Eval (arXiv:${ARXIV}) HTML Tables 1, 5, and 6, arXiv.org perpetual non-exclusive license.`,
  headline: 'Multi-Docker-Eval Fail-to-Pass (F2P) environment build success rate (%) across 40 repositories on SWE-Builder (Table 1) and RepoLaunch (Table 5), with per-language SWE-Builder F2P rates from Table 6 in parts and commit rate and resource metrics in stats.',
  parts: Object.fromEntries(LANG_COLS.map(([, key, name]) => [key, { name, group: 'Language' }])),
  stats: {
    commitRate: { name: 'Commit Rate', unit: '%', better: 'higher' },
    inputTokens: { name: 'Avg Input Tokens', unit: 'thousands', better: 'lower' },
    wallTime: { name: 'Wall Time', unit: 'seconds', better: 'lower' },
    cpuTime: { name: 'CPU Time', unit: 'seconds', better: 'lower' },
    maxRss: { name: 'Max RSS', unit: 'gb', better: 'lower' },
    dockerSize: { name: 'Avg Docker Size', unit: 'gb', better: 'lower' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const tables = parseLtxTables(html);
    const t1 = tables.find((x) => /Table 1\b/i.test(x.caption) && /SWE-Builder/i.test(x.caption));
    const t5 = tables.find((x) => /Table 5\b/i.test(x.caption) && /RepoLaunch/i.test(x.caption));
    const t6 = tables.find((x) => /Table 6\b/i.test(x.caption) && /Programming Languages/i.test(x.caption));
    if (!t1) throw new Error('multi-docker-eval: Table 1 not found');

    const langByModel = new Map<string, Record<string, number>>();
    for (const r of (t6?.rows ?? []).slice(2)) {
      const m = (r[0] ?? '').trim().toLowerCase();
      if (!m) continue;
      const lm: Record<string, number> = {};
      for (const [col, key] of LANG_COLS) {
        const v = firstNum(r[col]);
        if (v !== undefined) lm[key] = round(v, 2);
      }
      if (Object.keys(lm).length) langByModel.set(m, lm);
    }

    const rows: LeaderboardRow[] = [];
    for (const [tbl, harness, withLangs] of [
      [t1, 'SWE-Builder', true],
      ...(t5 ? [[t5, 'RepoLaunch', false] as const] : []),
    ] as const) {
      for (const r of tbl.rows.slice(2)) {
        const raw = (r[0] ?? '').trim();
        if (!raw || isRefRow(raw)) continue;
        const f2p = firstNum(r[1]);
        if (f2p === undefined) continue;
        const metrics: Record<string, number> = withLangs ? { ...(langByModel.get(raw.toLowerCase()) ?? {}) } : {};
        const commit = firstNum(r[2]); if (commit !== undefined) metrics.commitRate = round(commit, 2);
        const inK = firstNum(r[3]); if (inK !== undefined) metrics.inputTokens = round(inK, 2);
        const outK = firstNum(r[4]);
        const wallKs = firstNum(r[5]); if (wallKs !== undefined) metrics.wallTime = round(wallKs * 1000, 1);
        const cpuKs = firstNum(r[6]); if (cpuKs !== undefined) metrics.cpuTime = round(cpuKs * 1000, 1);
        const rss = firstNum(r[7]); if (rss !== undefined) metrics.maxRss = round(rss, 2);
        const dsz = firstNum(r[8]); if (dsz !== undefined) metrics.dockerSize = round(dsz, 3);
        rows.push({
          model: guardSnapshot(raw),
          harness,
          score: round(f2p, 2),
          ...(outK !== undefined ? { tokens: round(outK * 1000, 0) } : {}),
          metrics,
        });
      }
    }
    if (rows.length < 18) throw new Error(`multi-docker-eval: expected >=18 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
