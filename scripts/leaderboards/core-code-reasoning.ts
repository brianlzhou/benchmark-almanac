// CoRe (Purdue University, arXiv:2507.05269): static-analysis code reasoning benchmark across C/C++, Java, and Python.
// Reads the three CSV tables published on corebench.github.io (dependency classification, trace generation, and
// dependency source enumeration). The headline score is the plain mean of each model's overall score across the three
// static-analysis task formats.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';

const URL = 'https://corebench.github.io/';
const BASE = 'https://corebench.github.io/core_results';

const r2 = (v: number) => Math.round(v * 100) / 100;

function parseNoHeaderCsv(text: string): Map<string, [number, number, number, number]> {
  const out = new Map<string, [number, number, number, number]>();
  for (const line of text.trim().split(/\r?\n/)) {
    if (!line.trim()) continue;
    const cols = line.split(',').map((s) => s.trim());
    if (cols.length < 5) continue;
    const vals = cols.slice(1, 5).map(Number);
    if (vals.every(Number.isFinite)) out.set(cols[0], vals as [number, number, number, number]);
  }
  return out;
}

const board: Leaderboard = {
  benchmark: 'core-code-reasoning',
  url: URL,
  feed: `${BASE}/dep_classification.csv`,
  terms: 'Public leaderboard CSVs published by the CoRe authors on corebench.github.io.',
  headline: 'The site reports three separate static-analysis tables without one combined aggregate, so this is the plain mean of each model\u2019s overall scores across dependency classification, trace generation, and source enumeration.',
  aliases: {
    'GPT o4-mini': 'o4-mini',
    'Claude 3.7': 'claude-3-7-sonnet',
    'Qwen3 235B': 'qwen3-235b-a22b',
  },
  parts: {
    depClassification: { name: 'Dependency classification', group: 'Task format' },
    traceGeneration: { name: 'Trace generation', group: 'Task format' },
    sourceEnumeration: { name: 'Source enumeration', group: 'Task format' },
    depData: { name: 'Data dependency', group: 'Classification' },
    depControl: { name: 'Control dependency', group: 'Classification' },
    depInfoflow: { name: 'Information flow', group: 'Classification' },
    traceData: { name: 'Data dependency', group: 'Trace' },
    traceControl: { name: 'Control dependency', group: 'Trace' },
    traceInfoflow: { name: 'Information flow', group: 'Trace' },
    enumData: { name: 'Data dependency', group: 'Enumeration' },
    enumControl: { name: 'Control dependency', group: 'Enumeration' },
    enumInfoflow: { name: 'Information flow', group: 'Enumeration' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const [depTxt, traceTxt, enumTxt] = await Promise.all([
      fetchText(`${BASE}/dep_classification.csv`),
      fetchText(`${BASE}/trace.csv`),
      fetchText(`${BASE}/enum.csv`),
    ]);
    const dep = parseNoHeaderCsv(depTxt);
    const trace = parseNoHeaderCsv(traceTxt);
    const en = parseNoHeaderCsv(enumTxt);

    const rows: LeaderboardRow[] = [];
    for (const [model, d] of dep) {
      const t = trace.get(model);
      const e = en.get(model);
      if (!t || !e) continue;
      const score = r2((d[3] + t[3] + e[3]) / 3);
      rows.push({
        model,
        score,
        metrics: {
          depClassification: d[3],
          traceGeneration: t[3],
          sourceEnumeration: e[3],
          depData: d[0],
          depControl: d[1],
          depInfoflow: d[2],
          traceData: t[0],
          traceControl: t[1],
          traceInfoflow: t[2],
          enumData: e[0],
          enumControl: e[1],
          enumInfoflow: e[2],
        },
      });
    }
    if (rows.length < 8) throw new Error(`Expected at least 8 CoRe rows, got ${rows.length}`);
    return rows;
  },
};

export default board;
