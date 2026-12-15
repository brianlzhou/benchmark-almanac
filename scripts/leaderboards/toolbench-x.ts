import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchArxivHtml, firstNum, guardSnapshot, isRefRow, parseLtxTables, round } from '../lib/boards/np-ax4-tables.ts';

// Tables 3 and 6 identify the Gemini row as Gemini-3.1-Flash-Lite.
const MODEL_MAP: Record<string, { model: string; setting?: string }> = {
  'Gemini-3.1-Flash': { model: 'Gemini-3.1-Flash-Lite' },
  'Qwen-3.0-30B-A3B-Instruct': { model: 'Qwen3-30B-A3B-Instruct' },
  'Qwen-3.5-35B-A3B': { model: 'Qwen3.5-35B-A3B', setting: 'non-thinking' },
  'Qwen-3.5-35B-A3B-Thinking': { model: 'Qwen3.5-35B-A3B', setting: 'thinking' },
};

const board: Leaderboard = {
  benchmark: 'toolbench-x',
  static: 'paper',
  url: 'https://arxiv.org/abs/2606.25819',
  feed: 'https://arxiv.org/html/2606.25819',
  terms: 'Tables 2 and 3 from the ToolBench-X paper (arXiv:2606.25819, CC BY 4.0).',
  headline: 'Overall task accuracy across 1,106 multi-step tool-use workflows with injected reliability hazards.',
  parts: {
    parallel: { name: 'Parallel', group: 'Task type' },
    sequential: { name: 'Sequential', group: 'Task type' },
    mixture: { name: 'Mixture', group: 'Task type' },
  },
  stats: {
    crossSource: { name: 'Cross-source conflict', unit: '%', better: 'higher' },
    execution: { name: 'Execution failure', unit: '%', better: 'higher' },
    invocation: { name: 'Invocation error', unit: '%', better: 'higher' },
    outputDrift: { name: 'Output drift', unit: '%', better: 'higher' },
    specDrift: { name: 'Specification drift', unit: '%', better: 'higher' },
    lowTools: { name: 'At most 3 tools', unit: '%', better: 'higher' },
    fourTools: { name: '4 tools', unit: '%', better: 'higher' },
    highTools: { name: 'At least 5 tools', unit: '%', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml('2606.25819');
    const tables = parseLtxTables(html);
    const t2 = tables.find((t) => /Table\s+2\b/i.test(t.caption) && /ToolBench-X/i.test(t.caption));
    if (!t2) throw new Error('ToolBench-X Table 2 not found');
    const t3 = tables.find((t) => /Table\s+3\b/i.test(t.caption) && /tool-count/i.test(t.caption));
    const toolMap = new Map<string, { lowTools?: number; fourTools?: number; highTools?: number }>();
    if (t3) {
      for (const r of t3.rows) {
        const raw = r[0]?.trim() ?? '';
        if (!raw || isRefRow(raw) || raw === 'N') continue;
        const a = firstNum(r[1]);
        const b = firstNum(r[2]);
        const c = firstNum(r[3]);
        if (a === undefined) continue;
        const norm = raw === 'Gemini-3.1-Flash-Lite' ? 'Gemini-3.1-Flash' : raw;
        toolMap.set(norm, {
          lowTools: round(a * 100, 1),
          ...(b !== undefined ? { fourTools: round(b * 100, 1) } : {}),
          ...(c !== undefined ? { highTools: round(c * 100, 1) } : {}),
        });
      }
    }
    const rows: LeaderboardRow[] = [];
    for (const r of t2.rows) {
      const raw = r[0]?.trim() ?? '';
      if (!raw || isRefRow(raw)) continue;
      const overall = firstNum(r[9]);
      if (overall === undefined) continue;
      const mapped = MODEL_MAP[raw];
      const model = guardSnapshot(mapped ? mapped.model : raw);
      const p = (idx: number) => {
        const v = firstNum(r[idx]);
        return v !== undefined ? round(v * 100, 1) : undefined;
      };
      const metrics: Record<string, number> = {};
      const entries: [string, number | undefined][] = [
        ['parallel', p(1)],
        ['sequential', p(2)],
        ['mixture', p(3)],
        ['crossSource', p(4)],
        ['execution', p(5)],
        ['invocation', p(6)],
        ['outputDrift', p(7)],
        ['specDrift', p(8)],
      ];
      for (const [k, v] of entries) if (v !== undefined) metrics[k] = v;
      Object.assign(metrics, toolMap.get(raw) ?? {});
      rows.push({
        model,
        ...(mapped?.setting ? { setting: mapped.setting } : {}),
        score: round(overall * 100, 1),
        metrics,
      });
    }
    return rows;
  },
};

export default board;
