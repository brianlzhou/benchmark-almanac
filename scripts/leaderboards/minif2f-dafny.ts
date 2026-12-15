import {
  cleanLtxCell,
  fetchArxivHtml,
  firstNum,
  parseAllHtmlTables,
} from '../lib/boards/pb2-ax11-tables.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const ARXIV = '2512.10187';

function mapModel(raw: string): string | null {
  const s = cleanLtxCell(raw);
  if (/^(?:Dafny Verifier|Lean grind)$/i.test(s)) return null;
  if (s === 'GPT-OSS 20B') return 'gpt-oss-20b';
  if (s === 'Qwen 3 Coder 480B') return 'Qwen3-Coder-480B-A35B-Instruct';
  if (s === 'Qwen 3 32B') return 'Qwen3-32B';
  if (s === 'Qwen 3 Coder 30B') return 'Qwen3-Coder-30B-A3B-Instruct';
  return s;
}

export default {
  benchmark: 'minif2f-dafny',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from miniF2F-Dafny (arXiv:${ARXIV}, Table 2), licensed under arXiv.org perpetual non-exclusive license.`,
  parts: {
    passAt2: { name: 'Pass@2', group: 'Sampling', unit: '%', better: 'higher' },
    passAt4: { name: 'Pass@4', group: 'Sampling', unit: '%', better: 'higher' },
  },
  headline:
    'Pass@1 theorem-proving solve rate (%) across all 244 miniF2F-Dafny test problems in Table 2 of arXiv:2512.10187, with Pass@2 and Pass@4 in parts. Higher is better. Non-LLM automated verifier baselines (Dafny Verifier and Lean grind) are excluded.',
  aliases: {
    'Claude Opus 4.6': 'claude-opus-4-6',
    'Claude Sonnet 4.5': 'claude-sonnet-4-5',
    'Claude Sonnet 4': 'claude-sonnet-4',
    'Claude Haiku 4.5': 'claude-haiku-4-5',
    'gpt-oss-20b': 'gpt-oss-20b',
    'Qwen3-Coder-480B-A35B-Instruct': 'qwen3-coder-480b-a35b',
    'Qwen3-32B': 'qwen3-32b',
    'Qwen3-Coder-30B-A3B-Instruct': 'qwen3-coder-30b-a3b-instruct',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const tables = parseAllHtmlTables(html);
    const t = tables.find(
      (tbl) => tbl.rows.some((r) => /Pass@1/i.test(r.join(' ')) && /@4/i.test(r.join(' '))),
    );
    if (!t) throw new Error('minif2f-dafny: Table 2 not found');

    const rows: LeaderboardRow[] = [];
    for (const r of t.rows.slice(1)) {
      if (r.length < 5) continue;
      const model = mapModel(r[0] ?? '');
      if (!model) continue;
      const p1 = firstNum(r[2]);
      const p2 = firstNum(r[3]);
      const p4 = firstNum(r[4]);
      if (p1 === undefined || p2 === undefined || p4 === undefined) continue;
      rows.push({
        model,
        score: p1,
        metrics: { passAt2: p2, passAt4: p4 },
      });
    }
    if (rows.length !== 8) throw new Error(`minif2f-dafny: expected 8 LLM rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
