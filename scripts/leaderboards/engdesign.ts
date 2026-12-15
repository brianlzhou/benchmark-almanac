import {
  cleanLtxCell,
  fetchArxivHtml,
  firstNum,
  parseLtxTables,
} from '../lib/boards/pb2-ax11-tables.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const ARXIV = '2509.16204';

interface ModelSpec {
  model: string;
  setting?: string;
}

const MODEL_MAP: Record<string, ModelSpec> = {
  'GPT-4o': { model: 'gpt-4o-2024-08-06' },
  'Gemini-2.0-Flash': { model: 'Gemini-2.0-Flash (paper pointer mismatch)' },
  'Claude-3.7-Sonnet': { model: 'Claude 3.7 Sonnet', setting: 'standard' },
  'Claude-3.7-Thinking': { model: 'Claude 3.7 Sonnet', setting: 'thinking (16k budget)' },
  'o1': { model: 'o1' },
  'o3': { model: 'o3', setting: 'medium' },
  'o3-high': { model: 'o3', setting: 'high' },
  'o4-mini': { model: 'o4-mini', setting: 'medium' },
  'o4-mini-high': { model: 'o4-mini', setting: 'high' },
  'Gemini-2.5-Pro': { model: 'Gemini 2.5 Pro Preview 03-25' },
};

const TEXT_ONLY_MODELS = new Set(['DeepSeek-v3', 'DeepSeek-R1']);

export default {
  benchmark: 'engdesign',
  static: 'paper',
  url: `https://arxiv.org/abs/${ARXIV}`,
  feed: `https://arxiv.org/html/${ARXIV}`,
  terms: `Static paper results from EngDesign (arXiv:${ARXIV}, Tables 2 and 6), arXiv.org perpetual non-exclusive license.`,
  parts: {
    aicd: { name: 'Analog IC Design', group: 'Engineering Domains', unit: '%', better: 'higher' },
    arch: { name: 'Computer Architecture', group: 'Engineering Domains', unit: '%', better: 'higher' },
    ctrl: { name: 'Control Design', group: 'Engineering Domains', unit: '%', better: 'higher' },
    dhd: { name: 'Digital Hardware Design', group: 'Engineering Domains', unit: '%', better: 'higher' },
    mech: { name: 'Mechanical Systems', group: 'Engineering Domains', unit: '%', better: 'higher' },
    os: { name: 'Operating System Design', group: 'Engineering Domains', unit: '%', better: 'higher' },
    robo: { name: 'Robotics', group: 'Engineering Domains', unit: '%', better: 'higher' },
    sigp: { name: 'Signal Processing', group: 'Engineering Domains', unit: '%', better: 'higher' },
    stru: { name: 'Structural Design', group: 'Engineering Domains', unit: '%', better: 'higher' },
  },
  stats: {
    avgScore: { name: 'Average Partial-Credit Score', unit: 'score', better: 'higher' },
  },
  headline:
    'Overall average pass rate (%) over three trials across all 101 multimodal engineering design tasks in Table 2 of EngDesign (arXiv:2509.16204), with nine domain pass rates in parts and overall partial-credit score from Table 6 in stats. Text-only DeepSeek-v3 and DeepSeek-R1 rows are excluded to avoid mixing modality subsets. Table 5 provides exact snapshots (gpt-4o-2024-08-06, o1-2024-12-17, o3-2025-04-16, o4-mini-2025-04-16, claude-3-7-sonnet-20250219, gemini-2.5-pro-preview-03-25), while Gemini-2.0-Flash is guarded because Table 5 lists gemini-1.5-pro.',
  aliases: {
    'gpt-4o-2024-08-06': 'gpt-4o-aug-2024',
    'Claude 3.7 Sonnet': 'claude-3-7-sonnet',
    'o1': 'o1',
    'o3': 'o3',
    'o4-mini': 'o4-mini',
    'Gemini 2.5 Pro Preview 03-25': 'gemini-2-5-pro-mar-2025',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV);
    const tables = parseLtxTables(html);
    const tPass = tables.find(
      (tbl) => /Table 2\b/i.test(tbl.caption) && /Average pass rate/i.test(tbl.caption),
    );
    const tScore = tables.find(
      (tbl) => /Table 6\b/i.test(tbl.caption) && /Average score results/i.test(tbl.caption),
    );
    if (!tPass || !tScore) throw new Error('engdesign: Table 2 or Table 6 not found');

    const scoreMap = new Map<string, number>();
    for (const r of tScore.rows.slice(1)) {
      if (r.length < 2) continue;
      const name = cleanLtxCell(r[0]);
      const val = firstNum(r[1]);
      if (name && val !== undefined) scoreMap.set(name, val);
    }

    const rows: LeaderboardRow[] = [];
    for (const r of tPass.rows.slice(1)) {
      if (r.length < 11) continue;
      const raw = cleanLtxCell(r[0]);
      if (!raw || TEXT_ONLY_MODELS.has(raw)) continue;
      const spec = MODEL_MAP[raw];
      const nums = r.slice(1, 11).map(firstNum);
      if (!spec || nums.some((x) => x === undefined)) continue;
      const v = nums as number[];
      const avgScore = scoreMap.get(raw);
      if (avgScore === undefined) throw new Error(`engdesign: missing Table 6 score for ${raw}`);
      rows.push({
        model: spec.model,
        ...(spec.setting ? { setting: spec.setting } : {}),
        score: v[0],
        metrics: {
          aicd: v[1],
          arch: v[2],
          ctrl: v[3],
          dhd: v[4],
          mech: v[5],
          os: v[6],
          robo: v[7],
          sigp: v[8],
          stru: v[9],
          avgScore,
        },
      });
    }
    if (rows.length !== 10) throw new Error(`engdesign: expected 10 rows, got ${rows.length}`);
    return rows;
  },
} satisfies Leaderboard;
