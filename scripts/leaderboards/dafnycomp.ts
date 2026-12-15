import {
  cleanLtxCell,
  fetchArxivHtml,
  firstNum,
  guardSnapshot,
  parseLtxTables,
} from '../lib/boards/pb2-ax11-tables.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const ARXIV = '2509.23061';

function mapModel(raw: string): string {
  const s = cleanLtxCell(raw);
  if (s === 'gpt-4o') return guardSnapshot('gpt-4o');
  if (s === 'o4-mini') return 'o4-mini';
  if (s === 'gpt-4.1') return 'GPT-4.1';
  // Section 4.2 footnotes explicitly specify claude-3.5-sonnet-20241022 and claude-4-sonnet-20250514
  if (s === 'claude-3.5-sonnet') return 'claude-3-5-sonnet-20241022';
  if (s === 'claude-4-sonnet') return 'Claude Sonnet 4';
  if (s === 'gemini-2.5-flash') return guardSnapshot('gemini-2.5-flash');
  if (s === 'gemini-2.5-pro') return guardSnapshot('gemini-2.5-pro');
  if (s === 'deepseek-r1') return guardSnapshot('deepseek-r1');
  if (s === 'deepseek-v3') return guardSnapshot('deepseek-v3');
  if (s === 'deepseek-v3.1') return 'DeepSeek-V3.1';
  if (s === 'qwen3-coder-480b-a35b-instruct') return 'Qwen3-Coder-480B-A35B';
  if (s === 'qwen2.5-coder-32b-instruct') return 'Qwen2.5-Coder-32B-Instruct';
  if (s === 'qwq-32b') return 'QwQ-32B';
  return s;
}

export default {
  benchmark: 'dafnycomp',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from DafnyComp (arXiv:${ARXIV}, Table 1), licensed under CC BY-NC-SA 4.0.`,
  parts: {
    verAt1: { name: 'Verified Rate @1', group: 'Verification Rate', unit: '%', better: 'higher' },
    verAt2: { name: 'Verified Rate @2', group: 'Verification Rate', unit: '%', better: 'higher' },
    verAt4: { name: 'Verified Rate @4', group: 'Verification Rate', unit: '%', better: 'higher' },
    synAt1: { name: 'Syntax Correct Rate @1', group: 'Syntax Correctness', unit: '%', better: 'higher' },
    synAt2: { name: 'Syntax Correct Rate @2', group: 'Syntax Correctness', unit: '%', better: 'higher' },
    synAt4: { name: 'Syntax Correct Rate @4', group: 'Syntax Correctness', unit: '%', better: 'higher' },
    synAt8: { name: 'Syntax Correct Rate @8', group: 'Syntax Correctness', unit: '%', better: 'higher' },
  },
  headline:
    'Formal verification Pass@8 rate (%) across 300 compositional multi-function Dafny programs from Table 1 of DafnyComp (arXiv:2509.23061), matching the primary Pass@8 comparison highlighted in Sections 4.1 and 4.3, with Verified Rate @1/@2/@4 and Syntax Correct Rate @1/@2/@4/@8 in parts. Higher is better. Claude snapshots follow Section 4.2 footnotes, and undated gpt-4o, gemini-2.5-pro, gemini-2.5-flash, deepseek-r1, and deepseek-v3 are guarded.',
  aliases: {
    'o4-mini': 'o4-mini',
    'GPT-4.1': 'gpt-4-1',
    'claude-3-5-sonnet-20241022': 'claude-3-5-sonnet-october-2024',
    'Claude Sonnet 4': 'claude-sonnet-4',
    'DeepSeek-V3.1': 'deepseek-v3-1',
    'Qwen3-Coder-480B-A35B': 'qwen3-coder-480b-a35b',
    'Qwen2.5-Coder-32B-Instruct': 'qwen2-5-coder-32b-instruct',
    'QwQ-32B': 'qwq-32b',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const tables = parseLtxTables(html);
    const t = tables.find(
      (tbl) => /Table 1\b/i.test(tbl.caption) && tbl.rows.some((r) => /Verified Rate/i.test(r.join(' '))),
    );
    if (!t) throw new Error('dafnycomp: Table 1 not found');

    const rows: LeaderboardRow[] = [];
    for (const r of t.rows.slice(2)) {
      if (r.length < 9) continue;
      const rawModel = cleanLtxCell(r[0]);
      if (!rawModel || /Models$/i.test(rawModel)) continue;
      const nums = r.slice(1, 9).map(firstNum);
      if (nums.some((x) => x === undefined)) continue;
      const v = nums as number[];
      rows.push({
        model: mapModel(rawModel),
        score: v[7],
        metrics: {
          synAt1: v[0],
          synAt2: v[1],
          synAt4: v[2],
          synAt8: v[3],
          verAt1: v[4],
          verAt2: v[5],
          verAt4: v[6],
        },
      });
    }
    if (rows.length !== 13) throw new Error(`dafnycomp: expected 13 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
