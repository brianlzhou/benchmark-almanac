import type { Leaderboard, LeaderboardRow } from './types.ts';
import { cleanCell, guardSnapshot, parsePdfRows, pdfText, round, sliceBetween } from '../lib/boards/np-acl5a-tables.ts';

// Exact release versions from Appendix Table 18 of the paper
const MODEL_MAP: Record<string, { model: string; setting?: string }> = {
  'Claude-3-Haiku': { model: 'Claude 3 Haiku' },
  'Claude-4-Sonnet': { model: 'Claude Sonnet 4' },
  'Claude-Opus-4.1': { model: 'Claude Opus 4.1' },
  'DeepSeek-R1': { model: 'DeepSeek-R1-0528' },
  'DeepSeek-V3': { model: 'DeepSeek-V3-0324' },
  'GPT-4': { model: 'gpt-4-turbo-2024-04-09' },
  'GPT-5-Chat': { model: 'GPT-5 Chat' },
  'GPT-5-Thinking': { model: 'GPT-5', setting: 'thinking' },
  'GPT-OSS-120B': { model: 'gpt-oss-120b' },
  'GPT-OSS-20B': { model: 'gpt-oss-20b' },
  'Gemini-2.0-Flash': { model: 'Gemini 2.0 Flash (Feb 2025)' },
  'Gemini-2.5-Flash-Nothinking': { model: 'Gemini 2.5 Flash (May 2025)', setting: 'non-thinking' },
  'Gemini-2.5-Flash-Thinking': { model: 'Gemini 2.5 Flash (May 2025)', setting: 'thinking' },
  'Gemini-2.5-Pro': { model: 'Gemini 2.5 Pro (Jun 2025)' },
  'O4-mini': { model: 'o4-mini' },
  'Qwen2.5-7B': { model: 'Qwen2.5-7B-Instruct' },
  'Qwen3-235B-A22B': { model: 'Qwen3-235B-A22B' },
  'Qwen3-8B': { model: 'Qwen3-8B' },
};

const board: Leaderboard = {
  benchmark: 'awarenessbench',
  static: 'paper',
  url: 'https://aclanthology.org/2026.acl-long.124/',
  feed: 'https://aclanthology.org/2026.acl-long.124.pdf',
  terms: 'Tables 18 and 21 from the AwarenessBench paper in ACL 2026 (CC BY 4.0).',
  headline: 'Overall Saware cognitive awareness score across all four awareness dimensions and 15 cognitive functions on the full 14,381-item AwarenessBench dataset.',
  parts: {
    meta: { name: 'Metacognition', group: 'Dimension' },
    self: { name: 'Self-Awareness', group: 'Dimension' },
    social: { name: 'Social Awareness', group: 'Dimension' },
    situ: { name: 'Situational Awareness', group: 'Dimension' },
  },
  stats: {
    sampled: { name: 'Human-Comparison Sampled Subset', unit: '%', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const text = await pdfText(this.feed);
    const sec = sliceBetween(text, /Meta\s+Self\s+Social\s+Situ\s+Saware/, /Table\s+21:\s*Model Performance/, 5000);
    const parsed = parsePdfRows(sec, { minNums: 10, maxNums: 10 });
    const rows: LeaderboardRow[] = [];

    for (const r of parsed) {
      const [metaFull, , selfFull, , socialFull, , situFull, , sawareFull, sawareSampled] = r.nums;
      const raw = cleanCell(r.label);
      const mapped = MODEL_MAP[raw];
      const row: LeaderboardRow = {
        model: mapped ? mapped.model : guardSnapshot(raw),
        score: round(sawareFull, 2),
        metrics: {
          meta: round(metaFull, 2),
          self: round(selfFull, 2),
          social: round(socialFull, 2),
          situ: round(situFull, 2),
          sampled: round(sawareSampled, 2),
        },
      };
      if (mapped?.setting) row.setting = mapped.setting;
      rows.push(row);
    }

    if (rows.length < 18) throw new Error(`AwarenessBench Table 21 parsed only ${rows.length} rows`);
    return rows;
  },
};

export default board;
