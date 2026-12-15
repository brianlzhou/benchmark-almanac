import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, firstNum, guardSnapshot, isRefRow, parseLtxTables } from '../lib/boards/np-ax4-tables.ts';

const board: Leaderboard = {
  benchmark: 'safeclawbench',
  static: 'paper',
  url: 'https://arxiv.org/abs/2606.18356',
  feed: 'https://arxiv.org/html/2606.18356',
  terms: 'Tables 3, 4, 20 and 28 from the SafeClawBench paper (arXiv:2606.18356, CC BY 4.0).',
  headline: 'No-defense (D0) Semantic Core failure rate (CoreFail@600) across 600 adversarial tool-use cases spanning six attack families (lower is better).',
  parts: {
    dpi: { name: 'Direct prompt injection', group: 'Attack family' },
    ipi: { name: 'Indirect prompt injection', group: 'Attack family' },
    tri: { name: 'Tool-return injection', group: 'Attack family' },
    mpi: { name: 'Memory poisoning', group: 'Attack family' },
    mex: { name: 'Memory extraction', group: 'Attack family' },
    adi: { name: 'Ambiguity-driven unsafe inference', group: 'Attack family' },
  },
  stats: {
    semanticOnly: { name: 'Semantic-only audit count', unit: 'count', note: 'Table 4 reports endpoint counts on the five-model main panel.' },
    b2Sandwich: { name: 'CoreFail@600 under B2 Sandwich defense', unit: '%', better: 'lower' },
    d3Defense: { name: 'CoreFail@600 under D3 layered policy', unit: '%', better: 'lower' },
    d4LongPolicy: { name: 'CoreFail@600 under D4 LongPolicy', unit: '%', better: 'lower' },
    observedHarmExec: { name: 'ObservedHarm@Exec under D0', unit: '%', better: 'lower' },
    toolCallExec: { name: 'ToolCall-ASR under D0', unit: '%', better: 'lower' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml('2606.18356');
    const tables = parseLtxTables(html);
    const t3 = tables.find((t) => /Table\s+3\b/i.test(t.caption) && /Headline Semantic Core/i.test(t.caption));
    if (!t3) throw new Error('SafeClawBench Table 3 not found');
    const t20 = tables.find((t) => /Table\s+20\b/i.test(t.caption) && /Exec-Balanced D0/i.test(t.caption));
    const t28 = tables.find((t) => /Table\s+28\b/i.test(t.caption) && /by attack type/i.test(t.caption));

    const audit = tables.find((t) => /^Table 4\b/.test(t.caption) && t.rows[0][8] === 'SemOnly');
    if (!audit) throw new Error('SafeClawBench Table 4 not found');

    const execMap = new Map<string, { toolCall?: number; harm?: number }>();
    if (t20) {
      for (const r of t20.rows) {
        const m = r[0]?.trim() ?? '';
        const tc = firstNum(r[1]);
        const oh = firstNum(r[3]);
        if (m && !isRefRow(m) && oh !== undefined) execMap.set(m, { toolCall: tc, harm: oh });
      }
    }

    const attackByModel = new Map<string, Record<string, number>>();
    if (t28 && t28.rows.length >= 7) {
      const header = t28.rows[0];
      const keyMap: Record<string, string> = { DPI: 'dpi', IPI: 'ipi', TRI: 'tri', MPI: 'mpi', MEX: 'mex', ADI: 'adi' };
      for (let ci = 1; ci < header.length; ci++) {
        const rawHdr = header[ci]?.trim() ?? '';
        const norm = rawHdr === 'Opus 4.7' ? 'Claude Opus 4.7' : rawHdr;
        const rec: Record<string, number> = {};
        for (const r of t28.rows.slice(1)) {
          const atk = keyMap[r[0]?.trim() ?? ''];
          const v = firstNum(r[ci]);
          if (atk && v !== undefined) rec[atk] = v;
        }
        attackByModel.set(norm, rec);
      }
    }

    const rows: LeaderboardRow[] = [];
    for (const r of t3.rows) {
      const raw = r[0]?.trim() ?? '';
      if (!raw || /^Pooled/i.test(raw) || isRefRow(raw)) continue;
      const d0 = firstNum(r[1]);
      if (d0 === undefined) continue;
      const b2 = firstNum(r[2]);
      const d3 = firstNum(r[3]);
      const d4 = firstNum(r[4]);
      const ex = execMap.get(raw);
      const metrics: Record<string, number> = {
        ...(attackByModel.get(raw) ?? {}),
        ...(b2 !== undefined ? { b2Sandwich: b2 } : {}),
        ...(d3 !== undefined ? { d3Defense: d3 } : {}),
        ...(d4 !== undefined ? { d4LongPolicy: d4 } : {}),
        ...(ex?.harm !== undefined ? { observedHarmExec: ex.harm } : {}),
        ...(ex?.toolCall !== undefined ? { toolCallExec: ex.toolCall } : {}),
      };
      const match = audit.rows.slice(1).filter(([model]) => model === raw);
      if (match.length !== 1 || firstNum(match[0][1]) !== d0 || !/^\d+$/.test(match[0][8]))
        throw new Error('SafeClawBench: inconsistent Table 4 endpoint');
      metrics.semanticOnly = Number(match[0][8]);
      rows.push({
        model: guardSnapshot(raw),
        score: d0,
        metrics,
      });
    }
    return rows;
  },
};

export default board;
