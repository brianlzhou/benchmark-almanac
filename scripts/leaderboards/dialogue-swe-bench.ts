import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, firstNum, guardSnapshot, isRefRow, parseLtxTables, round } from '../lib/boards/np-ax4-tables.ts';

const ARXIV_ID = '2606.13995';
const SOURCE_URL = `https://arxiv.org/abs/${ARXIV_ID}`;

const MODEL_ALIAS: Record<string, string> = {
  'Devstral 2 Small (24B)': 'Devstral Small 2',
  'Qwen 3 Coder (30-A-3B)': 'Qwen3-Coder-30B-A3B-Instruct',
};

function normHarness(raw: string): string {
  if (/^Ours/i.test(raw)) return 'Schema-Guided';
  return raw.replace(/\s+/g, ' ').trim();
}

const board: Leaderboard = {
  benchmark: 'dialogue-swe-bench',
  static: 'paper',
  url: SOURCE_URL,
  feed: `https://arxiv.org/html/${ARXIV_ID}`,
  harnesses: 'system',
  terms: 'Resolve rate (%) across three interactive agent scaffolds (OpenHands, OH Interactive, and Schema-Guided) from Tables 1 and 8 of arXiv:2606.13995. Average turns, agent steps, and per-problem cost are in stats.',
  headline: 'Resolve rate (%) across interactive coding agent scaffolds (Table 1)',
  stats: {
    promptTokens: { name: 'Average prompt tokens per problem', unit: 'tokens', better: 'lower' },
    tokens: { name: 'Average completion tokens per problem', unit: 'tokens', better: 'lower' },
    turns: { name: 'Avg Turns', unit: 'count', better: 'lower', note: 'Average user-agent dialogue turns per problem (Table 1)' },
    steps: { name: 'Avg Steps', unit: 'count', better: 'lower', note: 'Average agent action steps per problem (Table 1)' },
    cost: { name: 'Cost per problem', unit: 'usd', better: 'lower', note: 'Average API cost in USD per problem (Table 1)' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV_ID);
    const tables = parseLtxTables(html);

    const t1 = tables.find((t) => /Table\s*1\b/i.test(t.caption) && /Dialo-SWE-Bench/i.test(t.caption));
    if (!t1) throw new Error('dialogue-swe-bench: Table 1 not found');

    const usage = tables.find((t) => /^Table 8\b/.test(t.caption) && t.rows[0][2] === 'Prompt Tokens');
    if (!usage || usage.rows[0][3] !== 'Comp. Tokens') throw new Error('dialogue-swe-bench: Table 8 changed');
    // Table 8 uses alternate display labels. Join on both model and scaffold before resolution.
    const labels: Record<string, string> = {
      'GPT-5-mini': 'GPT-5 mini',
      'Qwen 3 Coder (30-A-3B)': 'Qwen3-Coder 30B-A3B',
    };
    function tokenCount(s: string): number {
      const match = s.match(/^(\d+(?:\.\d+)?)([KM])$/);
      if (!match) throw new Error('dialogue-swe-bench: unexpected token cell ' + s);
      return Number(match[1] + (match[2] === 'K' ? 'e3' : 'e6'));
    }

    const rows: LeaderboardRow[] = [];
    for (const r of t1.rows.slice(1)) {
      const raw = r[0]?.trim() ?? '';
      const rawH = r[1]?.trim() ?? '';
      if (!raw || !rawH || isRefRow(raw)) continue;
      const resolved = firstNum(r[3]);
      if (resolved === undefined) continue;

      const turns = firstNum(r[4]);
      const steps = firstNum(r[5]);
      const cost = firstNum(r[6]);
      const metrics: Record<string, number> = {};
      if (turns !== undefined) metrics.turns = round(turns, 1);
      if (steps !== undefined) metrics.steps = round(steps, 1);

      const agent = normHarness(rawH) === 'Schema-Guided' ? 'Schema-Guided (Ours)' : rawH;
      const cells = usage.rows.slice(1).filter(([model, h]) => model === (labels[raw] ?? raw) && h === agent);
      if (cells.length !== 1 || firstNum(cells[0][6]) !== cost || !['✓', '✗'].includes(r[2]))
        throw new Error('dialogue-swe-bench: check Table 8 match and Table 1 flags for ' + raw + ' / ' + agent);
      metrics.promptTokens = tokenCount(cells[0][2]);

      rows.push({
        model: MODEL_ALIAS[raw] ?? guardSnapshot(raw),
        open: r[2] === '✓',
        tokens: tokenCount(cells[0][3]),
        harness: normHarness(rawH),
        score: round(resolved),
        cost: cost !== undefined ? round(cost, 2) : undefined,
        metrics: Object.keys(metrics).length ? metrics : undefined,
      });
    }
    return rows;
  },
};

export default board;
