import {
  fetchArxivHtml,
  firstNum,
  isRefRow,
  parseLtxTables,
  round,
} from '../lib/boards/pb2-ax10-tables.ts';
import type { Leaderboard, LeaderboardRow } from './types.ts';

const ARXIV_ID = '2603.29186';
const HTML_URL = `https://arxiv.org/html/${ARXIV_ID}`;
const PAPER_URL = `https://arxiv.org/abs/${ARXIV_ID}`;

const ALIASES: Record<string, string> = {
  'GPT-5': 'gpt-5',
  'GPT-5-mini': 'gpt-5-mini',
};

export default {
  benchmark: 'slvmeval',
  static: 'paper',
  url: PAPER_URL,
  feed: HTML_URL,
  terms:
    'Static paper results from SLVMEval (arXiv:2603.29186, Table 2 and Appendix G.1), licensed under CC BY 4.0.',
  parts: {
    aesthetics: { name: 'Aesthetics', group: 'Video Quality', unit: '%', better: 'higher' },
    technical_quality: { name: 'Technical Quality', group: 'Video Quality', unit: '%', better: 'higher' },
    appearance_style: { name: 'Appearance Style', group: 'Video Quality', unit: '%', better: 'higher' },
    background_consistency: { name: 'Background Consistency', group: 'Video Quality', unit: '%', better: 'higher' },
    object_integrity: { name: 'Object Integrity', group: 'Video-Text Consistency', unit: '%', better: 'higher' },
    color: { name: 'Color', group: 'Video-Text Consistency', unit: '%', better: 'higher' },
    dynamics_degree: { name: 'Dynamics Degree', group: 'Video-Text Consistency', unit: '%', better: 'higher' },
    comprehensiveness: { name: 'Comprehensiveness', group: 'Video-Text Consistency', unit: '%', better: 'higher' },
    spatial_relationship: { name: 'Spatial Relationship', group: 'Video-Text Consistency', unit: '%', better: 'higher' },
    temporal_flow: { name: 'Temporal Flow', group: 'Video-Text Consistency', unit: '%', better: 'higher' },
  },
  headline:
    'Plain mean pairwise ranking accuracy (%) across all ten visual and temporal aspects on SLVMEval from Table 2 of arXiv:2603.29186. Higher is better. Exact snapshots from Appendix G.1 are gpt-5-2025-08-07 and gpt-5-mini-2025-08-07, while FP8-quantized Qwen3-VL-235B-A22B-Thinking-FP8, CLIPScore, and VideoScore remain unlinked.',
  aliases: ALIASES,
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await fetchArxivHtml(ARXIV_ID);
    const tables = parseLtxTables(html);
    const tbl = tables.find(
      (t) =>
        /Table 2\s*:\s*Accuracy \(%\) of each baseline system on SLVMEval/i.test(t.caption) &&
        t.rows.some((r) => r[0] === 'GPT-5'),
    );
    if (!tbl) throw new Error('slvmeval: Table 2 not found');

    const rows: LeaderboardRow[] = [];
    let mode: string | undefined;
    for (const r of tbl.rows) {
      const raw = (r[0] ?? '').trim();
      if (!raw) continue;
      if (/^Video-based$/i.test(raw)) {
        mode = 'Video-based';
        continue;
      }
      if (/^Text-based$/i.test(raw)) {
        mode = 'Caption-based';
        continue;
      }
      if (isRefRow(raw) || /^Human$/i.test(raw)) continue;

      const nums = r.slice(1).map(firstNum).filter((n): n is number => n !== undefined);
      if (nums.length < 10) continue;
      const [
        aesthetics,
        technicalQuality,
        appearanceStyle,
        backgroundConsistency,
        objectIntegrity,
        color,
        dynamicsDegree,
        comprehensiveness,
        spatialRelationship,
        temporalFlow,
      ] = nums;

      const isStandaloneMetric = /^(CLIPScore|VideoScore)$/i.test(raw);
      const model =
        raw === 'Qwen3'
          ? 'Qwen3-VL-235B-A22B-Thinking-FP8'
          : raw;
      const setting = isStandaloneMetric ? undefined : mode;
      const mean = round(nums.slice(0, 10).reduce((a, b) => a + b, 0) / 10, 2);

      rows.push({
        model,
        score: mean,
        ...(setting ? { setting } : {}),
        metrics: {
          aesthetics,
          technical_quality: technicalQuality,
          appearance_style: appearanceStyle,
          background_consistency: backgroundConsistency,
          object_integrity: objectIntegrity,
          color,
          dynamics_degree: dynamicsDegree,
          comprehensiveness,
          spatial_relationship: spatialRelationship,
          temporal_flow: temporalFlow,
        },
      });
    }
    if (rows.length !== 8) {
      throw new Error(`slvmeval: expected 8 rows, got ${rows.length}`);
    }
    return rows;
  },
} satisfies Leaderboard;
