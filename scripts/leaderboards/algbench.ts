import type { Leaderboard, LeaderboardRow } from './types.ts';
import { guardSnapshot, parsePdfRows, pdfText, round, sliceBetween } from '../lib/boards/np-acl5b-tables.ts';

const FEED = 'https://aclanthology.org/2026.findings-acl.1885.pdf';

const MODEL_MAP: Record<string, string> = {
  'grok4-vip': 'Grok 4',
  'gpt-o3': 'o3',
  'Qwen3-235B': 'Qwen3-235B (Jul 2025, variant unspecified)',
  'DeepSeek-R1': 'DeepSeek-R1',
  'Claude Opus': 'Claude Opus 4.5',
  'Distill-Qwen-32B': 'DeepSeek-R1-Distill-Qwen-32B',
  'Skyworker-OR1-32B': 'Skywork-OR1-32B',
};

const board: Leaderboard = {
  benchmark: 'algbench',
  static: 'paper',
  url: 'https://aclanthology.org/2026.findings-acl.1885/',
  feed: FEED,
  terms: 'Tables 3, 4, and 5 from the AlgBench Findings of ACL 2026 paper (ACL Anthology, CC BY 4.0).',
  headline: 'The paper reports accuracy across six algorithmic paradigms without a single combined total, so this is the plain mean of the six paradigm averages.',
  aliases: {
    'DeepSeek-R1': 'deepseek-r1',
  },
  parts: {
    euclidean: 'Euclidean-Structured',
    nonEuclidean: 'Non-Euclidean-Structured',
    localOpt: 'Local-Optimized',
    globalOpt: 'Global-Optimized',
    nonOpt: 'Non-Optimized',
    heuristicOpt: 'Heuristic-Optimized',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(FEED);
    const t4Top = sliceBetween(
      text,
      /Table 4:\s*Complete Models['’] performance[\s\S]{0,200}Euclidean-structured algorithms/,
      /local-optimized algorithms/,
      6000,
    );
    const t4Bot = sliceBetween(
      text,
      /Table 4:\s*Complete Models['’] performance[\s\S]{0,6000}local-optimized algorithms/,
      /Table 5:\s*Complete Models/,
      6000,
    );
    const t5 = sliceBetween(
      text,
      /Table 5:\s*Complete Models['’] performance[\s\S]{0,200}non-optimized algorithms/,
      /Figure 5:/,
      6000,
    );

    const topRows = parsePdfRows(t4Top, { minNums: 13, maxNums: 13 });
    const botRows = parsePdfRows(t4Bot, { minNums: 13, maxNums: 13 });
    const t5Rows = parsePdfRows(t5, { minNums: 7, maxNums: 7 });

    const byModel = new Map<string, Record<string, number>>();
    const order: string[] = [];
    for (const r of topRows) {
      order.push(r.label);
      byModel.set(r.label, {
        euclidean: round(r.nums[4] * 100, 1),
        nonEuclidean: round(r.nums[12] * 100, 1),
      });
    }
    for (const r of botRows) {
      const m = byModel.get(r.label);
      if (!m) continue;
      m.localOpt = round(r.nums[4] * 100, 1);
      m.globalOpt = round(r.nums[12] * 100, 1);
    }
    for (const r of t5Rows) {
      const m = byModel.get(r.label);
      if (!m) continue;
      m.nonOpt = round(r.nums[3] * 100, 1);
      m.heuristicOpt = round(r.nums[6] * 100, 1);
    }

    const rows: LeaderboardRow[] = [];
    for (const rawModel of order) {
      const m = byModel.get(rawModel);
      if (!m || m.localOpt === undefined || m.nonOpt === undefined) continue;
      const vals = [m.euclidean, m.nonEuclidean, m.localOpt, m.globalOpt, m.nonOpt, m.heuristicOpt];
      const model = MODEL_MAP[rawModel] ?? guardSnapshot(rawModel);
      rows.push({
        model,
        score: round(vals.reduce((a, b) => a + b, 0) / vals.length, 2),
        metrics: m,
      });
    }
    return rows;
  },
};

export default board;
