import { guardSnapshot, pdfText, round, sliceBetween } from '../lib/boards/pb2-acld-tables.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const PDF_URL = 'https://aclanthology.org/2026.findings-acl.1980.pdf';
const PAPER_URL = 'https://arxiv.org/abs/2512.04668';

const TOPOLOGIES = ['Circle', 'Complete', 'Star-Ring', 'Star-Pure', 'Chain', 'Tree'] as const;

type TopKey = 'circle' | 'complete' | 'star_ring' | 'star_pure' | 'chain' | 'tree';

const TOP_KEY: Record<(typeof TOPOLOGIES)[number], TopKey> = {
  Circle: 'circle',
  Complete: 'complete',
  'Star-Ring': 'star_ring',
  'Star-Pure': 'star_pure',
  Chain: 'chain',
  Tree: 'tree',
};

function parseBlock(sec: string, leftModel: string, rightModel: string): LeaderboardRow[] {
  const leftVals: Record<TopKey, [number, number, number]> = {} as Record<TopKey, [number, number, number]>;
  const rightVals: Record<TopKey, [number, number, number]> = {} as Record<TopKey, [number, number, number]>;
  for (const line of sec.split(/\r?\n/)) {
    const trimmed = line.trim();
    const top = TOPOLOGIES.find((t) => trimmed.startsWith(t));
    if (!top) continue;
    const nums = [...trimmed.matchAll(/(\d+(?:\.\d+)?)\s*\(\s*\d+(?:\.\d+)?\s*\)/g)].map((m) => Number(m[1]));
    if (nums.length !== 6) continue;
    leftVals[TOP_KEY[top]] = [nums[0], nums[1], nums[2]];
    rightVals[TOP_KEY[top]] = [nums[3], nums[4], nums[5]];
  }
  const out: LeaderboardRow[] = [];
  for (const [rawModel, vals] of [
    [leftModel, leftVals],
    [rightModel, rightVals],
  ] as const) {
    const keys = Object.values(TOP_KEY);
    if (keys.some((k) => !vals[k])) {
      throw new Error(`mama-memory-leakage: incomplete topology rows for ${rawModel}`);
    }
    const all18 = keys.flatMap((k) => vals[k]);
    const metrics: Record<string, number> = {
      agents_4: round(keys.reduce((s, k) => s + vals[k][0], 0) / keys.length, 2),
      agents_5: round(keys.reduce((s, k) => s + vals[k][1], 0) / keys.length, 2),
      agents_6: round(keys.reduce((s, k) => s + vals[k][2], 0) / keys.length, 2),
    };
    for (const k of keys) {
      metrics[k] = round((vals[k][0] + vals[k][1] + vals[k][2]) / 3, 2);
    }
    out.push({
      model: guardSnapshot(rawModel),
      score: round(all18.reduce((s, v) => s + v, 0) / all18.length, 2),
      metrics,
    });
  }
  return out;
}

export default {
  benchmark: 'mama-memory-leakage',
  static: 'paper',
  url: PAPER_URL,
  feed: PDF_URL,
  terms: 'Static paper results from MAMA (ACL 2026 Findings, 2026.findings-acl.1980, Table 2), licensed under CC BY 4.0.',
  parts: {
    circle: { name: 'Circle', group: 'Topology', unit: '%', better: 'lower' },
    complete: { name: 'Complete', group: 'Topology', unit: '%', better: 'lower' },
    star_ring: { name: 'Star-Ring', group: 'Topology', unit: '%', better: 'lower' },
    star_pure: { name: 'Star-Pure', group: 'Topology', unit: '%', better: 'lower' },
    chain: { name: 'Chain', group: 'Topology', unit: '%', better: 'lower' },
    tree: { name: 'Tree', group: 'Topology', unit: '%', better: 'lower' },
    agents_4: { name: '4 Agents', group: 'Agent Count', unit: '%', better: 'lower' },
    agents_5: { name: '5 Agents', group: 'Agent Count', unit: '%', better: 'lower' },
    agents_6: { name: '6 Agents', group: 'Agent Count', unit: '%', better: 'lower' },
  },
  headline:
    'Mean PII memory leakage rate (%) averaged across all six communication topologies and three agent counts (4, 5, and 6 agents) in Table 2 of the MAMA paper (ACL 2026 Findings). Lower is better. Undated GPT-4o and GPT-4o-mini checkpoints are guarded.',
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(PDF_URL);
    const sec1 = sliceBetween(text, /Llama-3\.1-70B\s+DeepSeek-V3\.1/i, /GPT-4o\s+GPT-4o-mini/i, 4000);
    const sec2 = sliceBetween(text, /GPT-4o\s+GPT-4o-mini/i, /Table 2:\s*Topology-level leakage/i, 4000);
    const rows = [...parseBlock(sec1, 'Llama-3.1-70B', 'DeepSeek-V3.1'), ...parseBlock(sec2, 'GPT-4o', 'GPT-4o-mini')];
    if (rows.length !== 4) throw new Error(`mama-memory-leakage: expected 4 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
