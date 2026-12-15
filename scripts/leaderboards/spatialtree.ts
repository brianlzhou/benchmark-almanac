// SpatialTree (arXiv:2512.20617, Table 1): hierarchical four-level spatial intelligence benchmark
// (L1 Perception, L2 Mental Mapping, L3 Mental Simulation, L4 Agentic Competence) across 16 MLLMs.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperHtml, PAPER_TERMS } from '../lib/boards/arxiv-throttled.ts';
import { checked, grid, paperTables } from '../lib/boards/arxiv-span-tables.ts';
import { num } from '../lib/html.ts';

const FEED = 'https://arxiv.org/html/2512.20617';

function cleanVal(raw: string | undefined): number | undefined {
  const s = (raw ?? '').replace(/\\cellcolor\s+oai-(?:gray|green)-\d{3}\s*/gi, '').trim();
  return num(s);
}

function normModel(raw: string): { model: string; setting?: string } {
  const s = raw.trim();
  if (/^Gemini2\.5 Flash NT$/i.test(s)) return { model: 'Gemini 2.5 Flash (snapshot unspecified)', setting: 'Non-Thinking' };
  if (/^Gemini2\.5 Pro NT$/i.test(s)) return { model: 'Gemini 2.5 Pro (snapshot unspecified)', setting: 'Non-Thinking' };
  if (/^Gemini2\.5-Flash$/i.test(s)) return { model: 'Gemini 2.5 Flash (snapshot unspecified)', setting: 'Thinking' };
  if (/^Gemini2\.5-Pro$/i.test(s)) return { model: 'Gemini 2.5 Pro (snapshot unspecified)', setting: 'Thinking' };
  return { model: s };
}

const PARTS: [string, string, number][] = [
  ['geometry', 'L1 Geometry', 3],
  ['motion', 'L1 Motion', 4],
  ['relation', 'L1 Relation', 5],
  ['localization', 'L1 Localization', 6],
  ['orientation', 'L1 Orientation', 7],
  ['understanding', 'L2 Understanding', 8],
  ['memory', 'L2 Memory', 9],
  ['causalReasoning', 'L3 Causal Reasoning', 10],
  ['sequentialPlanning', 'L3 Sequential Planning', 11],
  ['goalExecution', 'L4 Goal Execution', 12],
  ['openExploration', 'L4 Open Exploration', 13],
];

const board: Leaderboard = {
  benchmark: 'spatialtree',
  static: 'paper',
  url: 'https://arxiv.org/abs/2512.20617',
  feed: FEED,
  terms: PAPER_TERMS,
  headline: 'Weighted average accuracy (%) across all 11 SpatialTree capabilities (L1 to L4) from Table 1.',
  parts: Object.fromEntries(PARTS.map(([k, label]) => [k, label])),
  aliases: {
    'Seed1.5vl': 'seed-1-5-vl',
    'Seed1.8': 'seed-1-8',
    'GLM4.5V': 'glm-4-5v',
    'Gemini3-Pro': 'gemini-3-pro',
    'Gemini3-Flash': 'gemini-3-flash',
    'Qwen2.5VL-7B': 'qwen2-5-vl-7b',
    'Qwen2.5VL-32B': 'qwen2-5-vl-32b',
    'Qwen2.5VL-72B': 'qwen2-5-vl-72b',
    'Qwen3VL-30B': 'qwen3-vl-30b-a3b-instruct',
    'Qwen3VL-235B': 'qwen3-vl-235b-a22b-instruct',
    'Kimi-VL-A3B': 'kimi-vl-a3b-instruct',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await paperHtml(FEED);
    const tbl = paperTables(html)
      .map(grid)
      .find((t) => t.length >= 20 && t[0]?.length === 14 && /L1 Perception/i.test(t[0]?.join(' ') ?? '') && /Avg/i.test(t[1]?.[2] ?? ''));
    if (!tbl) throw new Error('SpatialTree Table 1 not found');
    const rows: LeaderboardRow[] = [];
    for (const r of tbl.slice(3)) {
      const raw = (r[0] ?? '').trim();
      if (!raw || /\\rowcolor/i.test(raw)) continue;
      const avg = cleanVal(r[2]);
      if (avg === undefined) continue;
      const { model, setting } = normModel(raw);
      const metrics: Record<string, number> = {};
      for (const [k, , idx] of PARTS) {
        const v = cleanVal(r[idx]);
        if (v !== undefined) metrics[k] = v;
      }
      rows.push({ model, ...(setting ? { setting } : {}), score: avg, metrics });
    }
    return checked(rows, 16);
  },
};

export default board;
