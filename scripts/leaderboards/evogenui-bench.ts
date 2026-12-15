import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, firstNum, guardSnapshot, isRefRow, parseLtxTables } from '../lib/boards/np-ax3-tables.ts';

// Exact identifiers from Table 6: Qwen3-Coder -> qwen3-coder-480b-a35b-instruct
const CHECKPOINTS: Record<string, string> = {
  'Qwen3-Coder': 'Qwen3-Coder-480B-A35B-Instruct',
};

const board: Leaderboard = {
  benchmark: 'evogenui-bench',
  static: 'paper',
  url: 'https://arxiv.org/abs/2608.29387',
  feed: 'https://arxiv.org/html/2608.29387',
  terms: 'Tables 2, 6, and 9 from the EvoGenUI-Bench paper (arXiv:2608.29387, CC BY 4.0).',
  headline: 'Overall turn pass rate (TP) across 150 five-turn generative UI sessions spanning Presentation, Interaction, and Tool-grounded suites.',
  parts: {
    presentation: 'Presentation',
    interaction: 'Interaction',
    toolGrounded: 'Tool-grounded',
  },
  stats: {
    tpAt5: { name: 'All-5-Turns Episode Pass (TP@5)', unit: '%', better: 'higher' },
    cpt: { name: 'Continuous Passed Turns', unit: 'count', better: 'higher' },
    apr: { name: 'Adjacent Pass Rate', unit: '%', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml('2608.29387');
    const tables = parseLtxTables(html);
    const t2 = tables.find((t) => /Table\s+2\b/i.test(t.caption) && /Main results/i.test(t.caption));
    if (!t2) throw new Error('EvoGenUI-Bench Table 2 not found');
    const t9 = tables.find((t) => /Table\s+9\b/i.test(t.caption) && /Metric uncertainty/i.test(t.caption));
    const ciMap = new Map<string, [number, number]>();
    if (t9) {
      for (const r of t9.rows) {
        const name = r[0]?.trim() ?? '';
        const m = (r[1] ?? '').match(/\[\s*([\d.]+)\s*,\s*([\d.]+)\s*\]/);
        if (name && m) ciMap.set(name, [Number(m[1]), Number(m[2])]);
      }
    }
    const rows: LeaderboardRow[] = [];
    for (const r of t2.rows) {
      const raw = r[0]?.trim() ?? '';
      if (!raw || /^Model$/i.test(raw) || /^Aggregate$/i.test(raw) || isRefRow(raw)) continue;
      const tp = firstNum(r[13]);
      if (tp === undefined) continue;
      const presentation = firstNum(r[1]);
      const interaction = firstNum(r[5]);
      const toolGrounded = firstNum(r[9]);
      const tpAt5 = firstNum(r[14]);
      const cpt = firstNum(r[15]);
      const apr = firstNum(r[16]);
      const ci = ciMap.get(raw);
      const name = CHECKPOINTS[raw] ?? raw;
      rows.push({
        model: guardSnapshot(name),
        score: tp,
        ...(ci ? { low: ci[0], high: ci[1] } : {}),
        metrics: {
          ...(presentation !== undefined ? { presentation } : {}),
          ...(interaction !== undefined ? { interaction } : {}),
          ...(toolGrounded !== undefined ? { toolGrounded } : {}),
          ...(tpAt5 !== undefined ? { tpAt5 } : {}),
          ...(cpt !== undefined ? { cpt } : {}),
          ...(apr !== undefined ? { apr } : {}),
        },
      });
    }
    return rows;
  },
};

export default board;
