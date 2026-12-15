import type { Leaderboard, LeaderboardRow } from './types.ts';
import {
  fetchArxivHtml,
  parseLtxTables,
  firstNum,
  guardSnapshot,
  isRefRow,
  round,
} from '../lib/boards/pb2-ax9-tables.ts';

const ARXIV = '2605.10787';

// Undated multi-snapshot models (GPT-4o, Gemini-2.5-Pro, Claude-Sonnet-3.5, DeepSeek-V3, Kimi-K2, Qwen3-Max)
// stay guarded; Qwen3-Max has Sep 2025 and Jan 2026 snapshots and is undated in the May 2026 paper.
const MODEL_MAP: Record<string, string> = {
  'Claude-sonnet-3.5': 'Claude 3.5 Sonnet',
  'Qwen-3-max': 'Qwen3-Max (snapshot unspecified)',
};

export default {
  benchmark: 'complexmcp',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from ComplexMCP (arXiv:${ARXIV}) HTML Table 2, licensed under CC BY 4.0.`,
  aliases: {
    'Llama-3.1-405B-Instruct': 'llama-3-1-405b',
  },
  stats: {
    completionRate: { name: 'Subtask Completion Rate (Rc)', unit: '%', better: 'higher' },
    misbehavingRate: { name: 'Misbehaving Rate (Rb)', unit: '%', better: 'lower' },
    validInvocations: { name: 'Valid Tool Invocations', unit: 'count' },
    invalidInvocations: { name: 'Invalid Tool Invocations', unit: 'count', better: 'lower' },
    syntaxErrors: { name: 'Syntactic Errors', unit: 'count', better: 'lower' },
    toolResponseTokens: { name: 'Mean Tool Response Tokens', unit: 'tokens', better: 'lower' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const tables = parseLtxTables(html);
    const t2 = tables.find(
      (x) => /Table 2\b/i.test(x.caption) && /Overall evaluation results.*ComplexMCP/i.test(x.caption),
    );
    if (!t2) throw new Error('complexmcp: Table 2 not found');

    const rows: LeaderboardRow[] = [];
    for (const r of t2.rows.slice(2)) {
      const raw = (r[0] ?? '').trim();
      if (!raw || isRefRow(raw)) continue;

      const sr = firstNum(r[1]);
      if (sr === undefined) continue;

      const model = guardSnapshot(MODEL_MAP[raw] ?? raw);
      const metrics: Record<string, number> = {};
      const rc = firstNum(r[2]);
      const rb = firstNum(r[3]);
      const valid = firstNum(r[4]);
      const invalid = firstNum(r[5]);
      const syn = firstNum(r[6]);
      const outTok = firstNum(r[7]);
      const toolTok = firstNum(r[8]);

      if (rc !== undefined) metrics.completionRate = round(rc, 2);
      if (rb !== undefined) metrics.misbehavingRate = round(rb, 2);
      if (valid !== undefined) metrics.validInvocations = round(valid, 2);
      if (invalid !== undefined) metrics.invalidInvocations = round(invalid, 2);
      if (syn !== undefined) metrics.syntaxErrors = round(syn, 2);
      if (toolTok !== undefined) metrics.toolResponseTokens = round(toolTok, 0);

      const row: LeaderboardRow = {
        model,
        score: round(sr, 2),
        trials: 3,
        metrics,
      };
      if (outTok !== undefined) row.tokens = round(outTok, 0);
      rows.push(row);
    }

    if (rows.length < 16) throw new Error(`complexmcp: expected >=16 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
