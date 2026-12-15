// ArkEval (Shanghai Jiao Tong University, ASE 2026, arXiv:2602.08866): 502 executable ArkTS issue-resolution tasks.
// Reads the evaluation table from the public GitHub repository README.md.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { markdownTables } from '../lib/boards/github-markdown.ts';

const URL = 'https://github.com/SJTUjinmao/ArkEval';
const FEED = 'https://raw.githubusercontent.com/SJTUjinmao/ArkEval/main/README.md';

function pctInParens(cell: string | undefined): number | undefined {
  if (!cell) return undefined;
  const m = cell.match(/\(([0-9]+(?:\.[0-9]+)?)%\)/);
  if (m) return Number(m[1]);
  const plain = cell.match(/([0-9]+(?:\.[0-9]+)?)%/);
  return plain ? Number(plain[1]) : undefined;
}

const board: Leaderboard = {
  benchmark: 'arkeval',
  url: URL,
  feed: FEED,
  terms: 'Shanghai Jiao Tong University publishes ArkEval evaluation results publicly in its GitHub repository README.',
  stats: {
    compileAt1: { name: 'Compile@1', unit: '%', better: 'higher', note: 'Share of 502 ArkTS tasks whose generated patch compiles cleanly.' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const md = await fetchText(FEED);
    const tbl = markdownTables(md).find(
      (t) => t[0]?.some((c) => /Compile@1/i.test(c)) && t[0]?.some((c) => /Pass@1/i.test(c)),
    );
    if (!tbl) throw new Error('ArkEval results table not found in README.md');
    const head = tbl[0];
    const iCompile = head.findIndex((c) => /Compile@1/i.test(c));
    const iPass = head.findIndex((c) => /Pass@1/i.test(c));
    const rows: LeaderboardRow[] = [];
    for (const r of tbl.slice(1)) {
      const model = r[0]?.trim();
      const passAt1 = pctInParens(r[iPass]);
      if (!model || passAt1 === undefined || !Number.isFinite(passAt1)) continue;
      const compileAt1 = pctInParens(r[iCompile]);
      rows.push({
        model,
        score: passAt1,
        ...(compileAt1 !== undefined && Number.isFinite(compileAt1) ? { metrics: { compileAt1 } } : {}),
      });
    }
    if (rows.length < 5) throw new Error(`ArkEval returned only ${rows.length} rows`);
    return rows;
  },
};

export default board;
