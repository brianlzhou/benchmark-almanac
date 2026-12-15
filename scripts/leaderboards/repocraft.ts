import {
  cleanLtxCell,
  fetchArxivHtml,
  firstNum,
  guardSnapshot,
  parseLtxTables,
} from '../lib/boards/pb2-ax11-tables.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const ARXIV = '2509.16198';

function mapHarness(raw: string): string {
  const s = cleanLtxCell(raw);
  if (/^Codex CLI$/i.test(s)) return 'Codex';
  if (/^Claude Code CLI$/i.test(s)) return 'Claude Code';
  if (/^Gemini CLI$/i.test(s)) return 'Gemini CLI';
  if (/^OpenHands$/i.test(s)) return 'OpenHands';
  return s;
}

function mapModel(raw: string): string {
  const s = cleanLtxCell(raw);
  if (/^o3-mini$/i.test(s)) return 'o3-mini';
  if (/^Qwen3-Coder$/i.test(s)) return 'Qwen3-Coder-480B-A35B-Instruct';
  if (/^o3\s+pro$/i.test(s)) return 'o3-pro';
  if (/^gemini\s+2\.5\s+pro$/i.test(s)) return guardSnapshot('Gemini 2.5 Pro');
  if (/^claude\s+4\s+sonnet$/i.test(s)) return 'Claude Sonnet 4';
  return s;
}

function parseSlashPair(raw: string): [number, number] | undefined {
  const parts = cleanLtxCell(raw).split('/');
  if (parts.length < 2) return undefined;
  const a = firstNum(parts[0]);
  const b = firstNum(parts[1]);
  if (a === undefined || b === undefined) return undefined;
  return [a, b];
}

export default {
  benchmark: 'repocraft',
  static: 'paper',
  harnesses: 'system',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from RepoCraft (arXiv:${ARXIV}, Table 2), licensed under CC BY 4.0.`,
  parts: {
    coverage: { name: 'Functional Coverage', group: 'Repository Quality', unit: '%', better: 'higher' },
    voteRate: { name: 'Voting Rate', group: 'Repository Quality', unit: '%', better: 'higher' },
    novelty: { name: 'Novelty Rate', group: 'Repository Quality', unit: '%', better: 'higher' },
  },
  stats: {
    files: { name: 'Generated Files', unit: 'count', better: 'higher' },
    loc: { name: 'Lines of Code', unit: 'count', better: 'higher' },
    codeTokens: { name: 'Generated Code Tokens', unit: 'tokens', better: 'higher' },
  },
  headline:
    'Execution-verified test Pass Rate (%) across six benchmark repositories (1,052 tasks) from Table 2 of RepoCraft (arXiv:2509.16198), excluding the Human Developers gold reference row. Functional Coverage, Voting Rate, and Novelty Rate (%) are in parts, and generated repository scale (Files, LOC, Code Tokens) is in stats. Sec. 5.2 specifies Qwen3-Coder-480B-A35B-Instruct, and undated Gemini 2.5 Pro is guarded.',
  aliases: {
    'o3-mini': 'o3-mini',
    'o3-pro': 'o3-pro',
    'Qwen3-Coder-480B-A35B-Instruct': 'qwen3-coder-480b-a35b',
    'Claude Sonnet 4': 'claude-sonnet-4',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const tables = parseLtxTables(html);
    const t = tables.find(
      (tbl) => /Table 2\b/i.test(tbl.caption) && /RepoCraft/i.test(tbl.caption),
    );
    if (!t) throw new Error('repocraft: Table 2 not found');

    const rows: LeaderboardRow[] = [];
    for (const r of t.rows.slice(1)) {
      if (r.length < 8) continue;
      const agent = cleanLtxCell(r[0]);
      const modelRaw = cleanLtxCell(r[1]);
      if (!agent || !modelRaw || /Gold Projects|Human Developers/i.test(`${agent} ${modelRaw}`)) continue;
      const cov = firstNum(r[2]);
      const nov = firstNum(r[3]);
      const pv = parseSlashPair(r[4]);
      const files = firstNum(r[5]);
      const loc = firstNum(r[6]);
      const codeTokens = firstNum(r[7]);
      if (
        cov === undefined ||
        nov === undefined ||
        !pv ||
        files === undefined ||
        loc === undefined ||
        codeTokens === undefined
      ) {
        continue;
      }
      rows.push({
        model: mapModel(modelRaw),
        harness: mapHarness(agent),
        score: pv[0],
        metrics: {
          coverage: cov,
          voteRate: pv[1],
          novelty: nov,
          files,
          loc,
          codeTokens,
        },
      });
    }
    if (rows.length !== 13) throw new Error(`repocraft: expected 13 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
